import { Terminal, FileCode2, Wrench } from "lucide-react";

export default async function ToolPage({
  params,
}: {
  params: Promise<{ toolId: string }>;
}) {
  const resolvedParams = await params;
  const { toolId } = resolvedParams;

  const toolDetails = {
    "terminal": {
      name: "Terminal",
      description: "Directly access shell instances in your current working directory.",
      icon: Terminal,
    },
    "code-generator": {
      name: "Code Generator",
      description: "Generate and scaffold boilerplate code instantly.",
      icon: FileCode2,
    },
  };

  const tool = toolDetails[toolId as keyof typeof toolDetails] || {
    name: "Custom Tool",
    description: "Launch your custom tools to extend mission control capabilities.",
    icon: Wrench,
  };

  const Icon = tool.icon;

  return (
    <div className="h-full flex flex-col relative" style={{ background: "var(--bg-primary)" }}>
      {/* Tool Header - Glassmorphism */}
      <header
        className="sticky top-0 z-10 flex flex-col px-6 py-4 backdrop-blur-md border-b shrink-0"
        style={{
          background: "var(--bg-primary)",
          borderColor: "var(--border-subtle)",
          backgroundColor: "rgba(10, 10, 11, 0.8)", // Linear-like blur bg
        }}
      >
        <div className="flex items-center gap-3 mb-1">
          <div
            className="w-8 h-8 rounded-md flex items-center justify-center border"
            style={{
              background: "var(--bg-secondary)",
              borderColor: "var(--border)",
            }}
          >
            <Icon size={16} style={{ color: "var(--text-primary)" }} />
          </div>
          <h1 className="text-xl font-semibold tracking-tight">{tool.name}</h1>
        </div>
        <p className="text-sm pl-11" style={{ color: "var(--text-secondary)" }}>
          {tool.description}
        </p>
      </header>

      {/* Tool Workspace */}
      <div className="flex-1 p-6 overflow-auto relative">
        {/* Placeholder Content Area */}
        <div
          className="h-full w-full rounded-xl border border-dashed flex flex-col items-center justify-center gap-4"
          style={{ borderColor: "var(--border)", background: "var(--bg-secondary)" }}
        >
          <Icon size={32} style={{ color: "var(--text-tertiary)" }} className="opacity-50" />
          <div className="text-center">
            <h3 className="text-sm font-medium mb-1" style={{ color: "var(--text-primary)" }}>
              {tool.name} tool integration pending
            </h3>
            <p className="text-xs" style={{ color: "var(--text-tertiary)" }}>
              The UI and backend integration for this custom tool will be implemented here.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
