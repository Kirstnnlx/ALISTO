export default function Divider({ text }: { text: string }) {
  return (
    <div className="my-5 flex items-center gap-4">
      <div className="h-px flex-1 bg-[#D5C9B8]" />
      <span className="text-[10px] font-semibold tracking-[0.12em] text-[#665B49]">{text}</span>
      <div className="h-px flex-1 bg-[#D5C9B8]" />
    </div>
  );
}