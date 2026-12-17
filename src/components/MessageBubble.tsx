export function MessageBubble({ text }: { text: string }) {
  return (
    <div className="wa-bubble p-4 text-sm leading-relaxed break-words select-all">
      {text}
    </div>
  );
}
