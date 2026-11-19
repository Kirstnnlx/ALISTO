export default function Divider({ text }: { text: string }) {
  return (
    <div className="my-5 flex items-center gap-4">
      <div className="h-px flex-1 bg-alisto-stepper-line" />
      <span className="text-[10px] font-semibold tracking-[0.12em] text-alisto-earth">{text}</span>
      <div className="h-px flex-1 bg-alisto-stepper-line" />
    </div>
  );
}