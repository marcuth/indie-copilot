import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { BILLING_FREQUENCIES, type BillingFrequency } from "@/lib/billing"
import { useId, type ReactElement } from "react"
import { Label } from "@/components/ui/label"

interface BillingFrequencySelectProps {
    value: BillingFrequency | undefined
    onChange: (value: BillingFrequency) => void
}

export function BillingFrequencySelect({
    value,
    onChange,
}: BillingFrequencySelectProps): ReactElement {
    const id = useId()

    return (
        <div className="space-y-1">
            <Label htmlFor={id} className="text-xs font-semibold">
                Frequência de cobrança
            </Label>
            <Select
                value={value ?? ""}
                onValueChange={(next) => onChange(next as BillingFrequency)}
            >
                <SelectTrigger id={id} className="w-full">
                    <SelectValue placeholder="Não informada" />
                </SelectTrigger>
                <SelectContent>
                    {BILLING_FREQUENCIES.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                            {item.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
    )
}
