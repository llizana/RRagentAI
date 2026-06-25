import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export default function Markdown({ text }) {
  return (
    <div className="md-root">
      <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml>
        {String(text ?? "")}
      </ReactMarkdown>
    </div>
  );
}
