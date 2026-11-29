import { InMemoryTransport } from "@modelcontextprotocol/server"
import { readFileSync, mkdtempSync, rmSync } from "node:fs"
import { Client } from "@modelcontextprotocol/client"
import { afterEach, test } from "node:test"
import { DatabaseSync } from "node:sqlite"
import assert from "node:assert/strict"
import { tmpdir } from "node:os"
import { join } from "node:path"

import {
    SCHEMA_VERSION,
    defaultDatabasePath,
    openDatabase,
} from "../src/database"
import { createServer } from "../src/server"

// O schema vem do próprio backend, para o teste quebrar se ele mudar.
const rust = readFileSync("src-tauri/src/db.rs", "utf8")
const SCHEMA = /const SCHEMA: &str = "([^"]+)";/.exec(rust)![1]

const cleanups: (() => unknown)[] = []

afterEach(async () => {
    for (const cleanup of cleanups.splice(0).reverse()) await cleanup()
})

function createDatabaseFile(): string {
    const directory = mkdtempSync(join(tmpdir(), "indie-copilot-mcp-"))
    cleanups.push(() => rmSync(directory, { recursive: true, force: true }))
    const path = join(directory, "indie-copilot.db")
    const db = new DatabaseSync(path)
    db.exec(`${SCHEMA}; PRAGMA user_version = ${SCHEMA_VERSION};`)
    db.close()
    return path
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Result = any

async function connect() {
    const db = openDatabase(createDatabaseFile())
    cleanups.push(() => db.close())
    const [serverSide, clientSide] = InMemoryTransport.createLinkedPair()
    await createServer(db, "test").connect(serverSide)
    const client = new Client({ name: "test", version: "1" })
    await client.connect(clientSide)
    cleanups.push(() => client.close())

    const call = async (
        name: string,
        args: Record<string, unknown> = {},
    ): Promise<Result> => {
        const result = await client.callTool({ name, arguments: args })
        assert.ok(!result.isError, `${name}: ${JSON.stringify(result.content)}`)
        return result.structuredContent
    }
    const fails = async (
        name: string,
        args: Record<string, unknown>,
        expected: RegExp,
    ): Promise<void> => {
        const result = await client.callTool({ name, arguments: args })
        assert.ok(result.isError, `${name} deveria falhar`)
        assert.match(JSON.stringify(result.content), expected)
    }

    return { db, client, call, fails }
}

test("a versão do schema acompanha o backend", () => {
    const version = /const SCHEMA_VERSION: i64 = (\d+);/.exec(rust)![1]
    assert.equal(SCHEMA_VERSION, Number(version))
})

test("o caminho padrão segue o app_data_dir do Tauri", () => {
    assert.equal(defaultDatabasePath({ INDIE_COPILOT_DB_PATH: "x.db" }), "x.db")
    assert.equal(
        defaultDatabasePath({ APPDATA: "roaming" }, "win32"),
        join("roaming", "dev.marcuth.indie-copilot", "indie-copilot.db"),
    )
    assert.equal(
        defaultDatabasePath({ XDG_DATA_HOME: "data" }, "linux"),
        join("data", "dev.marcuth.indie-copilot", "indie-copilot.db"),
    )
    assert.match(defaultDatabasePath({}, "darwin"), /Application Support/)
})

test("não cria banco nem aceita outra versão de schema", () => {
    const path = createDatabaseFile()
    assert.throws(() => openDatabase(`${path}.missing`), /não encontrado/)
    const db = new DatabaseSync(path)
    db.exec("PRAGMA user_version = 99")
    db.close()
    assert.throws(() => openDatabase(path), /versão 99/)
})

test("as ferramentas são anotadas e não expõem provedores", async () => {
    const { client } = await connect()
    const { tools } = await client.listTools()
    assert.equal(tools.length, 11)
    for (const tool of tools) {
        assert.doesNotMatch(tool.name, /provider|setting|chat/)
        assert.equal(
            typeof tool.annotations?.readOnlyHint,
            "boolean",
            tool.name,
        )
    }
})

test("cria e edita projetos mantendo os campos não informados", async () => {
    const { call, fails, db } = await connect()
    const created = await call("create_project", {
        name: "App",
        slogan: "oi",
        categoryId: "ia",
    })
    assert.equal(created.category, "IA")
    assert.equal(created.planning.length, 12)
    db.prepare("UPDATE projects SET logo = 'data:image/webp;base64,AA'").run()

    const updated = await call("update_project", {
        projectId: created.id,
        description: "texto",
    })
    assert.equal(updated.slogan, "oi")
    assert.equal(updated.description, "texto")
    assert.equal("logo" in updated, false)
    assert.equal(
        db.prepare("SELECT logo FROM projects").get()?.logo,
        "data:image/webp;base64,AA",
    )

    const cleared = await call("update_project", {
        projectId: created.id,
        slogan: "",
        categoryId: "",
    })
    assert.equal(cleared.slogan, undefined)
    assert.equal(cleared.categoryId, undefined)
    assert.equal((await call("list_projects")).projects.length, 1)

    await fails("create_project", { name: "  " }, /nome/)
    await fails(
        "update_project",
        { projectId: created.id, categoryId: "nope" },
        /desconhecida/,
    )
    await fails("get_project", { projectId: "nope" }, /não encontrado/)
})

test("grava seções validadas pelos schemas do app", async () => {
    const { call, fails } = await connect()
    const { id } = await call("create_project", { name: "App" })

    const first = await call("update_planning_section", {
        projectId: id,
        section: "swot",
        data: { strengths: ["rápido"] },
    })
    assert.deepEqual(first.content.weaknesses, [])
    assert.equal(first.progress.completed, 1)

    const merged = await call("update_planning_section", {
        projectId: id,
        section: "swot",
        data: { threats: ["concorrência"] },
    })
    assert.deepEqual(merged.content.strengths, ["rápido"])

    const replaced = await call("update_planning_section", {
        projectId: id,
        section: "swot",
        data: { threats: ["x"] },
        replace: true,
    })
    assert.deepEqual(replaced.content.strengths, [])

    await fails(
        "update_planning_section",
        { projectId: id, section: "swot", data: { forcas: [] } },
        /desconhecidos.*forcas/,
    )
    await fails(
        "update_planning_section",
        {
            projectId: id,
            section: "roadmap",
            data: { milestones: [{ name: "v1", timeframe: "Q1", prazo: "x" }] },
        },
        /milestones\.0\.prazo/,
    )
    await fails(
        "update_planning_section",
        {
            projectId: id,
            section: "problemSolution",
            data: { problem: "só isso" },
        },
        /inválidos/,
    )
    await fails(
        "update_planning_section",
        {
            projectId: id,
            section: "userAcquisition",
            data: { strategy: "s", acquisitionChannels: ["orkut"] },
        },
        /inválidos/,
    )
    await fails(
        "update_planning_section",
        { projectId: id, section: "nope", data: {} },
        /./,
    )

    const project = await call("get_project", { projectId: id })
    const section = (key: string): Result =>
        project.planning.find((item: Result) => item.section === key)
    assert.deepEqual(section("swot").content.threats, ["x"])
    assert.equal(section("roadmap").content, null)

    const { schema } = await call("get_planning_schema", {
        section: "userAcquisition",
    })
    assert.match(JSON.stringify(schema), /cold-outreach/)
})

test("não destrói texto legado sem replace", async () => {
    const { call, fails, db } = await connect()
    const { id } = await call("create_project", { name: "App" })
    db.prepare("UPDATE projects SET financials = 'custos em texto puro'").run()

    const args = {
        projectId: id,
        section: "financials",
        data: { initialAndProjectedCosts: "R$ 10" },
    }
    await fails("update_planning_section", args, /formato antigo/)
    assert.equal(
        db.prepare("SELECT financials FROM projects").get()?.financials,
        "custos em texto puro",
    )
    await call("update_planning_section", { ...args, replace: true })
})

test("cria, edita e exclui notas", async () => {
    const { call, fails } = await connect()
    const { id } = await call("create_project", { name: "App" })
    const note = await call("create_note", {
        projectId: id,
        content: "ideia",
        categoryId: "future-ideas",
    })
    assert.equal(note.category.name, "Ideias Futuras")

    const edited = await call("update_note", {
        noteId: note.id,
        content: "ideia melhor",
    })
    assert.equal(edited.categoryId, "future-ideas")
    assert.equal(
        (await call("update_note", { noteId: note.id, categoryId: "" }))
            .categoryId,
        undefined,
    )
    assert.equal((await call("list_notes", { projectId: id })).notes.length, 1)

    await call("delete_note", { noteId: note.id })
    await fails("delete_note", { noteId: note.id }, /não encontrada/)
    await fails(
        "create_note",
        { projectId: "nope", content: "x" },
        /não encontrado/,
    )
})
