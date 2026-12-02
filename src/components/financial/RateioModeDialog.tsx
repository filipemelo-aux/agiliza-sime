import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ListChecks, Split } from "lucide-react";
import { type RateioModo, motivoRateioPorItemIndisponivel, podeRatearPorItem } from "@/lib/rateioModo";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPick: (modo: RateioModo) => void;
  composition: string;
  totalItens: number;
}

/** Pergunta qual modo de rateio o usuário quer antes de abrir o editor. */
export function RateioModeDialog({ open, onOpenChange, onPick, composition, totalItens }: Props) {
  const podeItem = podeRatearPorItem(composition, totalItens);
  const motivo = motivoRateioPorItemIndisponivel(composition, totalItens);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-sm">Como deseja ratear entre veículos?</DialogTitle>
          <DialogDescription className="text-xs">
            Escolha um dos dois modos. Eles não podem ser usados juntos.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-2">
          <Button
            type="button"
            variant="outline"
            className="h-auto w-full flex-col items-start gap-1 whitespace-normal p-3 text-left"
            onClick={() => onPick("valor")}
          >
            <span className="flex items-center gap-1.5 text-xs font-semibold">
              <Split className="h-3.5 w-3.5" /> Rateio por valor
            </span>
            <span className="text-[11px] font-normal leading-snug text-muted-foreground">
              Você informa quanto cada veículo paga do valor total.
            </span>
          </Button>

          <Button
            type="button"
            variant="outline"
            disabled={!podeItem}
            className="h-auto w-full flex-col items-start gap-1 whitespace-normal p-3 text-left"
            onClick={() => onPick("item")}
          >
            <span className="flex items-center gap-1.5 text-xs font-semibold">
              <ListChecks className="h-3.5 w-3.5" /> Rateio individual por item da nota
            </span>
            <span className="text-[11px] font-normal leading-snug text-muted-foreground">
              Cada item da lista recebe um veículo; o valor de cada veículo vem dos itens dele.
            </span>
          </Button>

          {!podeItem && <p className="text-[10px] text-muted-foreground">{motivo}</p>}
        </div>

        <Button type="button" variant="ghost" size="sm" className="h-7 self-start text-[11px]"
          onClick={() => onOpenChange(false)}>
          Cancelar
        </Button>
      </DialogContent>
    </Dialog>
  );
}

export default RateioModeDialog;
