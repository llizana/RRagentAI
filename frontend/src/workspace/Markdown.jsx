import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

function clean(raw) {
  return String(raw ?? "")
    .split("\n")
    .filter((line) => !/^[-*]\s*$/.test(line.trim()))  // elimina bullets vacíos
    .join("\n")
    .replace(/\n{3,}/g, "\n\n");                        // colapsa saltos triples+
}

export default function Markdown({ text }) {
  return (
    <div className="md-root">
      <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml>
        {clean(text)}
      </ReactMarkdown>
    </div>
  );
}
