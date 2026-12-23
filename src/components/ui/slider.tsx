import * as SliderPrimitive from "@radix-ui/react-slider";

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange(value: number): void;
}

export function Slider({ label, value, onChange, ...range }: SliderProps) {
  return (
    <SliderPrimitive.Root
      {...range}
      value={[value]}
      onValueChange={([next]) => onChange(next)}
      className="relative flex h-8 w-full touch-none items-center select-none"
    >
      <SliderPrimitive.Track className="relative h-2 grow overflow-hidden rounded-full bg-line">
        <SliderPrimitive.Range className="absolute h-full bg-primary" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb
        aria-label={label}
        className="block size-7 cursor-grab rounded-full border-[6px] border-white bg-primary shadow-md active:cursor-grabbing"
      />
    </SliderPrimitive.Root>
  );
}
