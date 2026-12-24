import { Slider as BaseSlider } from "@base-ui/react/slider";

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange(value: number): void;
}

export function Slider({ label, onChange, ...range }: SliderProps) {
  return (
    <BaseSlider.Root {...range} onValueChange={onChange} thumbAlignment="edge-client-only">
      <BaseSlider.Control className="flex h-8 w-full touch-none items-center select-none">
        <BaseSlider.Track className="h-2 grow rounded-full bg-line">
          <BaseSlider.Indicator className="rounded-full bg-primary" />
          {/* The focusable element is an input inside the thumb, so the ring is set here. */}
          <BaseSlider.Thumb
            aria-label={label}
            className="size-7 cursor-grab rounded-full border-[6px] border-white bg-primary shadow-md outline-offset-2 outline-accent active:cursor-grabbing has-focus-visible:outline-2"
          />
        </BaseSlider.Track>
      </BaseSlider.Control>
    </BaseSlider.Root>
  );
}
