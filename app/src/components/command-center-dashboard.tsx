"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowRight,
  AudioLines,
  Bot,
  CheckCircle2,
  Clock3,
  Expand,
  FolderKanban,
  Mic,
  MicOff,
  Radio,
  Sparkles,
  Terminal,
  Volume2,
  Wand2,
  X,
} from "lucide-react";

type FocusProject = {
  id: string;
  name: string;
  slug: string;
  color: string;
  currentFocus: string | null;
  nextAction: string | null;
  lastCaptureAt: string | null;
};

type PriorityTask = {
  id: string;
  title: string;
  status: string;
  priority: string;
  assignee: string;
  updatedAt: string;
  projectName: string | null;
  projectColor: string | null;
  projectSlug: string | null;
};

type RecentCapture = {
  id: string;
  title: string;
  summary: string | null;
  sourceType: string;
  createdAt: string;
  projectName: string | null;
  projectSlug: string | null;
  projectColor: string | null;
};

type LaunchpadItem = {
  href: string;
  title: string;
  description: string;
};

type BuildGalleryItem = {
  id: string;
  href: string;
  title: string;
  subtitle: string;
  status: string;
  accent: string;
};

type CommandCenterDashboardProps = {
  todayLabel: string;
  focusSummary: string;
  counts: {
    projects: number;
    openTasks: number;
    aiQueue: number;
    inProgress: number;
    completed: number;
    withFreshContext: number;
  };
  focusProjects: FocusProject[];
  priorityQueue: PriorityTask[];
  recentCaptures: RecentCapture[];
  launchpadItems: LaunchpadItem[];
  buildGalleryItems: BuildGalleryItem[];
};

type VoiceState = "idle" | "listening" | "thinking" | "speaking";

type ConsoleView = "summary" | "transcript" | "log";

type TranscriptEntry = {
  id: string;
  speaker: "system" | "user";
  text: string;
  timestamp: string;
};

type BrowserSpeechRecognitionAlternative = {
  transcript: string;
};

type BrowserSpeechRecognitionResult = {
  isFinal: boolean;
  0: BrowserSpeechRecognitionAlternative;
};

type BrowserSpeechRecognitionEvent = {
  resultIndex: number;
  results: ArrayLike<BrowserSpeechRecognitionResult>;
};

type BrowserSpeechRecognitionErrorEvent = {
  error: string;
};

type BrowserSpeechRecognition = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

type BrowserSpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

function formatDate(value?: string | null) {
  if (!value) return "No recent activity";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function statusLabel(status: string) {
  if (status === "in_progress") return "In Progress";
  if (status === "todo") return "Todo";
  if (status === "done") return "Done";
  if (status === "cancelled") return "Cancelled";
  return "Backlog";
}

function statusTone(status: string) {
  if (status === "in_progress") {
    return {
      background: "rgba(245, 166, 35, 0.12)",
      color: "#F5A623",
      borderColor: "rgba(245, 166, 35, 0.22)",
    };
  }

  if (status === "done") {
    return {
      background: "rgba(13, 161, 99, 0.12)",
      color: "#0DA163",
      borderColor: "rgba(13, 161, 99, 0.22)",
    };
  }

  if (status === "cancelled") {
    return {
      background: "rgba(239, 68, 68, 0.12)",
      color: "#F87171",
      borderColor: "rgba(239, 68, 68, 0.22)",
    };
  }

  return {
    background: "var(--bg-tertiary)",
    color: "var(--text-secondary)",
    borderColor: "var(--border)",
  };
}

function priorityLabel(priority: string) {
  if (priority === "none") return "Normal";
  return priority.charAt(0).toUpperCase() + priority.slice(1);
}

function priorityTone(priority: string) {
  if (priority === "urgent") return "#F87171";
  if (priority === "high") return "#FB923C";
  if (priority === "medium") return "#F5A623";
  if (priority === "low") return "#60A5FA";
  return "var(--text-tertiary)";
}

function voiceStateTone(state: VoiceState) {
  if (state === "idle") {
    return {
      label: "Idle",
      color: "#9CA3AF",
      background: "rgba(156,163,175,0.1)",
      borderColor: "rgba(156,163,175,0.2)",
    };
  }

  if (state === "listening") {
    return {
      label: "Listening",
      color: "#8BE9F8",
      background: "rgba(34,211,238,0.12)",
      borderColor: "rgba(34,211,238,0.24)",
    };
  }

  if (state === "thinking") {
    return {
      label: "Thinking",
      color: "#F5A623",
      background: "rgba(245,166,35,0.12)",
      borderColor: "rgba(245,166,35,0.24)",
    };
  }

  return {
    label: "Speaking",
    color: "#B6A8F9",
    background: "rgba(110,86,207,0.16)",
    borderColor: "rgba(182,168,249,0.24)",
  };
}

function getSpeechRecognitionConstructor(): BrowserSpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;

  const browserWindow = window as Window & {
    webkitSpeechRecognition?: BrowserSpeechRecognitionConstructor;
    SpeechRecognition?: BrowserSpeechRecognitionConstructor;
  };

  return browserWindow.SpeechRecognition || browserWindow.webkitSpeechRecognition || null;
}

function pickPreferredVoice() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return null;
  }

  const voices = window.speechSynthesis.getVoices();
  const preferredPatterns = [/david/i, /daniel/i, /alex/i, /guy/i, /male/i];

  for (const pattern of preferredPatterns) {
    const match = voices.find((voice) => pattern.test(voice.name));
    if (match) return match;
  }

  return voices.find((voice) => voice.lang.toLowerCase().startsWith("en")) || voices[0] || null;
}

function normalizeCommand(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function CommandCenterDashboard({
  todayLabel,
  focusSummary,
  counts,
  focusProjects,
  priorityQueue,
  recentCaptures,
  launchpadItems,
  buildGalleryItems,
}: CommandCenterDashboardProps) {
  const router = useRouter();
  const [briefingMode, setBriefingMode] = useState<"daily" | "weekly">("daily");
  const [wallMode, setWallMode] = useState(false);
  const [voiceState, setVoiceState] = useState<VoiceState>("idle");
  const [lastCommand, setLastCommand] = useState("Tap the core, wake orb, or microphone to brief the room.");
  const [voiceNotice, setVoiceNotice] = useState("Browser voice is standing by.");
  const [wakePanelOpen, setWakePanelOpen] = useState(false);
  const [transcriptOpen, setTranscriptOpen] = useState(true);
  const [consoleView, setConsoleView] = useState<ConsoleView>("summary");
  const [liveTranscript, setLiveTranscript] = useState("");
  const [voiceCapabilities, setVoiceCapabilities] = useState({ tts: false, stt: false });
  const [transcriptEntries, setTranscriptEntries] = useState<TranscriptEntry[]>(() => [
    {
      id: "entry-0",
      speaker: "system",
      text: "Jarvis dock online. Voice actions can narrate your brief and capture browser speech when supported.",
      timestamp: new Date().toISOString(),
    },
  ]);

  const timeoutIdsRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const transcriptIdRef = useRef(1);

  const appendTranscript = (speaker: TranscriptEntry["speaker"], text: string) => {
    if (!text.trim()) return;

    setTranscriptEntries((current) => {
      const nextEntry: TranscriptEntry = {
        id: `entry-${transcriptIdRef.current++}`,
        speaker,
        text: text.trim(),
        timestamp: new Date().toISOString(),
      };

      return [...current, nextEntry].slice(-10);
    });
  };

  const clearQueuedTransitions = () => {
    timeoutIdsRef.current.forEach((id) => window.clearTimeout(id));
    timeoutIdsRef.current = [];
  };

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const syncVoiceCapabilities = () => {
      const recognitionCtor = getSpeechRecognitionConstructor();
      setVoiceCapabilities({
        tts: "speechSynthesis" in window,
        stt: Boolean(recognitionCtor),
      });
    };

    const handleVoicesChanged = () => {
      syncVoiceCapabilities();
    };

    const frameId = window.requestAnimationFrame(syncVoiceCapabilities);

    if ("speechSynthesis" in window) {
      window.speechSynthesis.addEventListener("voiceschanged", handleVoicesChanged);
    }

    return () => {
      window.cancelAnimationFrame(frameId);
      clearQueuedTransitions();
      recognitionRef.current?.abort();
      recognitionRef.current = null;

      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        window.speechSynthesis.removeEventListener("voiceschanged", handleVoicesChanged);
      }
    };
  }, []);

  const briefingBullets = useMemo(() => {
    const daily = [
      `${counts.openTasks} open tasks are waiting across ${counts.projects} active projects.`,
      `${counts.aiQueue} items are already assigned to AI and ${counts.inProgress} tasks are actively moving.`,
      focusProjects[0]?.nextAction?.trim() || "Open the latest mission brief and turn the next idea into a concrete task.",
    ];

    const weekly = [
      `${counts.withFreshContext} of ${counts.projects} projects now have fresh restart context saved.`,
      `${counts.completed} completed tasks are on the board, with ${counts.openTasks} still available for the next sprint.`,
      focusProjects[0]?.currentFocus?.trim() || "Use captures to keep each project anchored to one clear mission summary.",
    ];

    return briefingMode === "daily" ? daily : weekly;
  }, [briefingMode, counts, focusProjects]);

  const signalItems = useMemo(() => {
    const items = [
      focusProjects[0]
        ? {
            title: `${focusProjects[0].name} is the current lead mission`,
            detail: focusProjects[0].nextAction?.trim() || "Review the latest brief and create the next task.",
          }
        : null,
      recentCaptures[0]
        ? {
            title: `Latest capture: ${recentCaptures[0].title}`,
            detail: `${recentCaptures[0].projectName || "Unassigned project"} • ${formatDate(recentCaptures[0].createdAt)}`,
          }
        : null,
      priorityQueue[0]
        ? {
            title: `Top queue item: ${priorityQueue[0].title}`,
            detail: `${priorityLabel(priorityQueue[0].priority)} priority • ${statusLabel(priorityQueue[0].status)}`,
          }
        : null,
    ].filter(Boolean);

    return items as { title: string; detail: string }[];
  }, [focusProjects, priorityQueue, recentCaptures]);

  const statusRailItems = useMemo(() => {
    return [
      {
        label: "Lead mission",
        value: focusProjects[0]?.name || "Awaiting mission",
      },
      {
        label: "Latest capture",
        value: recentCaptures[0]?.title || "No capture saved",
      },
      {
        label: "Top task",
        value: priorityQueue[0]?.title || "Queue is clear",
      },
      {
        label: "Mode",
        value: wallMode ? "Wall monitor" : "Desk monitor",
      },
    ];
  }, [focusProjects, recentCaptures, priorityQueue, wallMode]);

  const briefingNarration = useMemo(() => {
    const focusLead = focusProjects[0]?.name ? `Lead mission is ${focusProjects[0].name}.` : "No lead mission is selected yet.";
    const captureLead = recentCaptures[0]?.title ? `Latest capture is ${recentCaptures[0].title}.` : "No recent capture is loaded.";

    return [
      briefingMode === "daily" ? "Daily briefing online." : "Weekly briefing online.",
      focusLead,
      ...briefingBullets,
      captureLead,
    ].join(" ");
  }, [briefingBullets, briefingMode, focusProjects, recentCaptures]);

  const assistantConsoleLines = useMemo(() => {
    return [
      `Voice state: ${voiceStateTone(voiceState).label}`,
      `Last command: ${lastCommand}`,
      `Voice support: TTS ${voiceCapabilities.tts ? "online" : "offline"} • STT ${voiceCapabilities.stt ? "online" : "offline"}`,
      focusProjects[0]
        ? `Lead mission locked: ${focusProjects[0].name}`
        : "No lead mission selected yet.",
      priorityQueue[0]
        ? `Queue focus: ${priorityQueue[0].title}`
        : "Queue focus: nothing urgent right now.",
      liveTranscript
        ? `Live transcript: ${liveTranscript}`
        : `Narration sweep: ${briefingMode === "daily" ? "daily briefing ready" : "weekly summary online"}.`,
      `Voice note: ${voiceNotice}`,
    ];
  }, [briefingMode, focusProjects, lastCommand, liveTranscript, priorityQueue, voiceCapabilities.stt, voiceCapabilities.tts, voiceNotice, voiceState]);

  const waveformBars = useMemo(
    () => [32, 54, 28, 72, 48, 66, 24, 80, 52, 36, 70, 44, 62, 30, 58, 76, 34, 50],
    []
  );

  const voiceTone = voiceStateTone(voiceState);
  const quickCommandChips = ["Daily brief", "Weekly brief", "Open terminal", "Show queue"] as const;
  const continueMission = focusProjects[0] ?? null;
  const continueTask = priorityQueue[0] ?? null;
  const continueHref = continueMission ? `/projects/${continueMission.slug}` : continueTask?.projectSlug ? `/projects/${continueTask.projectSlug}` : "/";
  const continueLabel = continueMission
    ? `Continue ${continueMission.name}`
    : continueTask
      ? "Continue top task"
      : "Continue latest mission";
  const continueDetail = continueMission?.nextAction?.trim()
    || continueTask?.title?.trim()
    || "Open the latest project context and keep moving without rebuilding the story.";
  const consoleTabs: Array<{ id: ConsoleView; label: string }> = [
    { id: "summary", label: "Summary" },
    { id: "transcript", label: "Transcript" },
    { id: "log", label: "Command log" },
  ];
  const consoleSummaryCards = [
    {
      label: "Voice state",
      value: voiceTone.label,
      detail: voiceNotice,
    },
    {
      label: "Lead mission",
      value: focusProjects[0]?.name || "Awaiting mission",
      detail: priorityQueue[0]?.title || "No urgent queue item",
    },
    {
      label: "Mode",
      value: briefingMode === "daily" ? "Daily brief" : "Weekly brief",
      detail: wallMode ? "Wall monitor enabled" : "Desk monitor enabled",
    },
  ];

  const commandTargets = useMemo(() => {
    const projectsByName = focusProjects.map((project) => ({
      label: project.name,
      match: normalizeCommand(project.name),
      href: `/projects/${project.slug}`,
    }));

    const taskProjectTargets = priorityQueue
      .filter((task) => task.projectSlug && task.projectName)
      .map((task) => ({
        label: task.projectName as string,
        match: normalizeCommand(task.projectName as string),
        href: `/projects/${task.projectSlug}`,
      }));

    const captureProjectTargets = recentCaptures
      .filter((capture) => capture.projectSlug && capture.projectName)
      .map((capture) => ({
        label: capture.projectName as string,
        match: normalizeCommand(capture.projectName as string),
        href: `/projects/${capture.projectSlug}`,
      }));

    return [...projectsByName, ...taskProjectTargets, ...captureProjectTargets];
  }, [focusProjects, priorityQueue, recentCaptures]);

  const stopSpeaking = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
  };

  const stopVoiceSession = () => {
    clearQueuedTransitions();
    stopListening();
    stopSpeaking();
    setLiveTranscript("");
    setVoiceState("idle");
    setVoiceNotice("Voice session stopped.");
    setLastCommand("Voice session stopped.");
    appendTranscript("system", "Voice session stopped.");
  };

  const handleWallMode = async () => {
    setWallMode((current) => !current);

    if (typeof document === "undefined") {
      return;
    }

    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen failures and keep the denser layout toggle.
    }
  };

  const runBriefingSequence = (source: "core" | "orb" | "voice", commandText?: string) => {
    clearQueuedTransitions();
    stopSpeaking();

    const sourceLabel =
      source === "orb"
        ? "Wake orb pressed. Jarvis is briefing the room."
        : source === "voice"
          ? `Voice command received${commandText ? `: ${commandText}` : "."}`
          : "Core tapped. Running command briefing.";

    setWakePanelOpen(true);
    setTranscriptOpen(true);
    setLiveTranscript("");
    setLastCommand(sourceLabel);
    setVoiceNotice("Preparing the current briefing.");
    setVoiceState("thinking");
    appendTranscript("system", sourceLabel);

    const speakDelay = globalThis.setTimeout(() => {
      setVoiceState("speaking");
      appendTranscript("system", briefingNarration);

      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        setVoiceNotice("Speech synthesis is unavailable in this browser, so the transcript drawer is acting as the spoken brief.");
        const settleDelay = globalThis.setTimeout(() => setVoiceState("idle"), 1800);
        timeoutIdsRef.current.push(settleDelay);
        return;
      }

      const utterance = new SpeechSynthesisUtterance(briefingNarration);
      const preferredVoice = pickPreferredVoice();

      if (preferredVoice) {
        utterance.voice = preferredVoice;
      }

      utterance.rate = 0.97;
      utterance.pitch = 0.96;
      utterance.onstart = () => {
        setVoiceNotice("Speaking the current briefing out loud.");
      };
      utterance.onend = () => {
        setVoiceState("idle");
        setVoiceNotice("Briefing delivered. Tap the mic to listen for a follow-up command.");
      };
      utterance.onerror = () => {
        setVoiceState("idle");
        setVoiceNotice("The browser blocked speech playback. You can still read the transcript drawer below.");
      };

      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
    }, 420);

    timeoutIdsRef.current.push(speakDelay);
  };

  const scrollToSection = (sectionId: string) => {
    if (typeof document === "undefined") return;

    document.getElementById(sectionId)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const routeCommand = (rawCommand: string, source: "voice" | "dock" = "voice") => {
    const command = normalizeCommand(rawCommand);
    const sourcePrefix = source === "voice" ? "Voice routed:" : "Command routed:";

    if (!command) {
      return false;
    }

    if (command.includes("stop")) {
      stopVoiceSession();
      return true;
    }

    if (command.includes("daily brief") || command === "daily" || command.includes("brief me daily")) {
      setBriefingMode("daily");
      runBriefingSequence("voice", rawCommand);
      return true;
    }

    if (command.includes("weekly brief") || command === "weekly" || command.includes("brief me weekly")) {
      setBriefingMode("weekly");
      runBriefingSequence("voice", rawCommand);
      return true;
    }

    if (command.includes("start listening") || command === "listen" || command.includes("open mic")) {
      startListening();
      return true;
    }

    if (command.includes("show transcript") || command.includes("open transcript") || command.includes("show log")) {
      setTranscriptOpen(true);
      setWakePanelOpen(true);
      setLastCommand(`${sourcePrefix} show transcript`);
      setVoiceNotice("Transcript drawer opened.");
      appendTranscript("system", "Transcript drawer opened.");
      return true;
    }

    if (command.includes("hide transcript") || command.includes("hide log")) {
      setTranscriptOpen(false);
      setLastCommand(`${sourcePrefix} hide transcript`);
      setVoiceNotice("Transcript drawer hidden.");
      appendTranscript("system", "Transcript drawer hidden.");
      return true;
    }

    if (command.includes("wall mode") || command.includes("fullscreen")) {
      void handleWallMode();
      setLastCommand(`${sourcePrefix} wall mode`);
      setVoiceNotice("Switching display mode.");
      appendTranscript("system", "Switching display mode.");
      return true;
    }

    if (command.includes("open terminal")) {
      router.push("/tools/terminal");
      setLastCommand(`${sourcePrefix} open terminal`);
      setVoiceNotice("Opening Terminal tool.");
      appendTranscript("system", "Opening Terminal tool.");
      return true;
    }

    if (command.includes("open code generator") || command.includes("open generator")) {
      router.push("/tools/code-generator");
      setLastCommand(`${sourcePrefix} open code generator`);
      setVoiceNotice("Opening Code Generator.");
      appendTranscript("system", "Opening Code Generator.");
      return true;
    }

    if (command.includes("open latest mission") || command.includes("go home") || command.includes("open mission control")) {
      router.push("/");
      setLastCommand(`${sourcePrefix} open mission control`);
      setVoiceNotice("Returning to Mission Control.");
      appendTranscript("system", "Returning to Mission Control.");
      return true;
    }

    if ((command.includes("open project") || command.includes("go to project")) && commandTargets.length > 0) {
      const projectMatch = commandTargets.find((target) => command.includes(target.match));

      if (projectMatch) {
        router.push(projectMatch.href);
        setLastCommand(`${sourcePrefix} open project ${projectMatch.label}`);
        setVoiceNotice(`Opening ${projectMatch.label}.`);
        appendTranscript("system", `Opening ${projectMatch.label}.`);
        return true;
      }
    }

    if (command.includes("open top task") || command.includes("show top task")) {
      const topTaskTarget = priorityQueue[0]?.projectSlug ? `/projects/${priorityQueue[0].projectSlug}` : "/";
      router.push(topTaskTarget);
      setLastCommand(`${sourcePrefix} open top task`);
      setVoiceNotice("Opening the top queued project.");
      appendTranscript("system", "Opening the top queued project.");
      return true;
    }

    if (command.includes("open latest capture") || command.includes("show latest capture")) {
      const latestCaptureTarget = recentCaptures[0]?.projectSlug ? `/projects/${recentCaptures[0].projectSlug}` : "/";
      router.push(latestCaptureTarget);
      setLastCommand(`${sourcePrefix} open latest capture`);
      setVoiceNotice("Opening the latest capture project.");
      appendTranscript("system", "Opening the latest capture project.");
      return true;
    }

    if (command.includes("show queue") || command.includes("priority queue")) {
      scrollToSection("priority-queue");
      setLastCommand(`${sourcePrefix} show queue`);
      setVoiceNotice("Jumped to the priority queue.");
      appendTranscript("system", "Jumped to the priority queue.");
      return true;
    }

    if (command.includes("recent captures") || command.includes("show captures")) {
      scrollToSection("recent-captures");
      setLastCommand(`${sourcePrefix} show captures`);
      setVoiceNotice("Jumped to recent captures.");
      appendTranscript("system", "Jumped to recent captures.");
      return true;
    }

    if (command.includes("build gallery") || command.includes("show builds")) {
      scrollToSection("build-gallery");
      setLastCommand(`${sourcePrefix} show builds`);
      setVoiceNotice("Jumped to the build gallery.");
      appendTranscript("system", "Jumped to the build gallery.");
      return true;
    }

    if (command.includes("launchpad") || command.includes("show tools")) {
      scrollToSection("launchpad");
      setLastCommand(`${sourcePrefix} open launchpad`);
      setVoiceNotice("Jumped to the launchpad.");
      appendTranscript("system", "Jumped to the launchpad.");
      return true;
    }

    return false;
  };

  const triggerDockCommand = (command: string) => {
    setWakePanelOpen(true);
    const routed = routeCommand(command, "dock");

    if (!routed) {
      runBriefingSequence("voice", command);
    }
  };

  const startListening = () => {
    const RecognitionCtor = getSpeechRecognitionConstructor();

    setWakePanelOpen(true);
    setTranscriptOpen(true);
    clearQueuedTransitions();
    stopSpeaking();

    if (!RecognitionCtor) {
      setVoiceState("idle");
      setVoiceNotice("Speech recognition is unavailable in this browser. Chrome usually supports it via the Web Speech API.");
      setLastCommand("Speech recognition unavailable.");
      appendTranscript("system", "Speech recognition is unavailable in this browser.");
      return;
    }

    recognitionRef.current?.abort();

    const recognition = new RecognitionCtor();
    let capturedFinal = false;

    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onstart = () => {
      setVoiceState("listening");
      setLiveTranscript("");
      setLastCommand("Listening for a voice command...");
      setVoiceNotice("Listening. Try saying daily brief, weekly brief, open terminal, or open project Mission Control.");
    };

    recognition.onresult = (event) => {
      let interim = "";
      let finalText = "";

      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        const text = result[0]?.transcript?.trim() || "";

        if (result.isFinal) {
          finalText += `${text} `;
        } else {
          interim += `${text} `;
        }
      }

      const cleanInterim = interim.trim();
      const cleanFinal = finalText.trim();
      setLiveTranscript(cleanFinal || cleanInterim);

      if (!cleanFinal) return;

      capturedFinal = true;
      appendTranscript("user", cleanFinal);
      setLastCommand(`Voice heard: ${cleanFinal}`);
      setVoiceNotice("Command captured. Routing it through the command shell.");
      setVoiceState("thinking");

      recognition.stop();
      const followUpDelay = globalThis.setTimeout(() => {
        const routed = routeCommand(cleanFinal, "voice");
        if (!routed) {
          setVoiceNotice("No direct route matched, so Jarvis is answering with a briefing instead.");
          runBriefingSequence("voice", cleanFinal);
        }
      }, 380);
      timeoutIdsRef.current.push(followUpDelay);
    };

    recognition.onerror = (event) => {
      recognitionRef.current = null;
      setVoiceState("idle");
      setVoiceNotice(`Speech recognition error: ${event.error}.`);
      setLastCommand(`Speech recognition error: ${event.error}.`);
      appendTranscript("system", `Speech recognition error: ${event.error}.`);
    };

    recognition.onend = () => {
      recognitionRef.current = null;

      if (!capturedFinal) {
        setVoiceState("idle");
        setVoiceNotice("Listening window ended. Tap the mic and speak again if you want another command.");
      }
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const toggleWakePanel = () => {
    if (wakePanelOpen) {
      setWakePanelOpen(false);
      setVoiceNotice("Wake panel collapsed.");
      return;
    }

    setWakePanelOpen(true);
    runBriefingSequence("orb");
  };

  const lowerGridClass = wallMode
    ? "grid gap-4 2xl:grid-cols-[1.05fr_0.9fr_0.8fr]"
    : "grid gap-6 xl:grid-cols-[1.2fr_0.8fr]";

  return (
    <div className={wallMode ? "min-h-full px-4 py-4" : "min-h-full px-6 py-6"}>
      <div className={wallMode ? "mx-auto flex w-full max-w-[110rem] flex-col gap-4" : "mx-auto flex w-full max-w-7xl flex-col gap-6"}>
        <section
          className="command-surface overflow-hidden rounded-[28px] border"
          style={{
            borderColor: "rgba(110, 86, 207, 0.3)",
            background:
              "radial-gradient(circle at top left, rgba(110, 86, 207, 0.24), transparent 32%), radial-gradient(circle at top right, rgba(34, 211, 238, 0.12), transparent 26%), linear-gradient(180deg, rgba(17, 17, 19, 0.98), rgba(10, 10, 11, 1))",
          }}
        >
          <div className={wallMode ? "grid gap-5 px-5 py-5 lg:grid-cols-[1.2fr_0.8fr]" : "grid gap-6 px-6 py-6 lg:grid-cols-[1.15fr_0.85fr] lg:px-8 lg:py-8"}>
            <div>
              <div className="mb-3 flex flex-wrap items-center gap-2 text-xs uppercase tracking-[0.24em]" style={{ color: "#B6A8F9" }}>
                <Sparkles size={13} />
                {briefingMode === "daily" ? "Daily briefing" : "Weekly briefing"}
              </div>

              <div className="mb-3 flex flex-wrap items-center gap-3">
                <h1 className="text-3xl font-semibold tracking-tight lg:text-4xl">Mission Control</h1>
                <span
                  className="rounded-full border px-2.5 py-1 text-xs"
                  style={{
                    borderColor: "rgba(255,255,255,0.08)",
                    background: "rgba(255,255,255,0.03)",
                    color: "var(--text-secondary)",
                  }}
                >
                  {todayLabel}
                </span>
              </div>

              <p className="max-w-3xl text-sm leading-7" style={{ color: "var(--text-secondary)" }}>
                {focusSummary}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Link
                  href={continueHref}
                  className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors hover:border-[rgba(182,168,249,0.44)] hover:bg-[rgba(110,86,207,0.16)]"
                  style={{
                    borderColor: "rgba(182,168,249,0.28)",
                    background: "rgba(110,86,207,0.12)",
                    color: "#E9E2FF",
                  }}
                >
                  Continue where I left off
                  <ArrowRight size={14} />
                </Link>
                <div className="min-w-[14rem] text-xs leading-6" style={{ color: "var(--text-secondary)" }}>
                  <span className="font-medium" style={{ color: "var(--text-primary)" }}>{continueLabel}.</span>{" "}
                  {continueDetail}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2">
                {([
                  { id: "daily", label: "Daily" },
                  { id: "weekly", label: "Weekly" },
                ] as const).map((tab) => {
                  const active = briefingMode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setBriefingMode(tab.id)}
                      className="rounded-full border px-3 py-1.5 text-xs font-medium transition-colors"
                      style={{
                        borderColor: active ? "rgba(182, 168, 249, 0.38)" : "rgba(255,255,255,0.08)",
                        background: active ? "rgba(110, 86, 207, 0.18)" : "rgba(255,255,255,0.03)",
                        color: active ? "#E9E2FF" : "var(--text-secondary)",
                      }}
                    >
                      {tab.label}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => void handleWallMode()}
                  className="flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors"
                  style={{
                    borderColor: "rgba(255,255,255,0.08)",
                    background: wallMode ? "rgba(34, 211, 238, 0.12)" : "rgba(255,255,255,0.03)",
                    color: wallMode ? "#8BE9F8" : "var(--text-secondary)",
                  }}
                >
                  <Expand size={12} />
                  {wallMode ? "Exit wall mode" : "Wall mode"}
                </button>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                {[
                  {
                    label: "Active projects",
                    value: counts.projects,
                    icon: FolderKanban,
                    tone: "#8B5CF6",
                  },
                  {
                    label: "Open tasks",
                    value: counts.openTasks,
                    icon: Activity,
                    tone: "#F5A623",
                  },
                  {
                    label: "AI queue",
                    value: counts.aiQueue,
                    icon: Bot,
                    tone: "#22D3EE",
                  },
                ].map((card) => (
                  <div
                    key={card.label}
                    className="rounded-xl border p-4"
                    style={{
                      borderColor: "rgba(255,255,255,0.07)",
                      background: "rgba(255,255,255,0.03)",
                    }}
                  >
                    <div className="mb-2 flex items-center gap-2 text-xs" style={{ color: "var(--text-secondary)" }}>
                      <card.icon size={14} style={{ color: card.tone }} />
                      {card.label}
                    </div>
                    <div className="text-3xl font-semibold">{card.value}</div>
                  </div>
                ))}
              </div>

              <div className="mt-5 rounded-2xl border p-4" style={{ borderColor: "rgba(255,255,255,0.08)", background: "rgba(255,255,255,0.03)" }}>
                <div className="mb-3 flex items-center gap-2 text-xs uppercase tracking-[0.22em]" style={{ color: "var(--text-tertiary)" }}>
                  <Radio size={13} style={{ color: "#8BE9F8" }} />
                  System narration
                </div>
                <div className="grid gap-3 md:grid-cols-3">
                  {briefingBullets.map((bullet) => (
                    <div
                      key={bullet}
                      className="rounded-xl border p-3 text-sm leading-6"
                      style={{ borderColor: "rgba(255,255,255,0.06)", color: "var(--text-secondary)", background: "rgba(10,10,11,0.24)" }}
                    >
                      {bullet}
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5 rounded-2xl border px-4 py-3" style={{ borderColor: "rgba(255,255,255,0.08)", background: "rgba(255,255,255,0.02)" }}>
                <div className="mb-3 text-xs uppercase tracking-[0.22em]" style={{ color: "var(--text-tertiary)" }}>
                  Live status rail
                </div>
                <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-4">
                  {statusRailItems.map((item) => (
                    <div key={item.label} className="rounded-xl border px-3 py-3" style={{ borderColor: "rgba(255,255,255,0.06)", background: "rgba(10,10,11,0.28)" }}>
                      <div className="text-[11px] uppercase tracking-[0.18em]" style={{ color: "var(--text-tertiary)" }}>
                        {item.label}
                      </div>
                      <div className="mt-1 text-sm font-medium leading-6">{item.value}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid gap-4 lg:sticky lg:top-6 lg:self-start">
              <div
                className="rounded-[26px] border p-5"
                style={{
                  borderColor: voiceTone.borderColor,
                  background: "linear-gradient(180deg, rgba(255,255,255,0.05), rgba(255,255,255,0.025))",
                }}
              >
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs uppercase tracking-[0.24em]" style={{ color: "var(--text-tertiary)" }}>
                      Voice core
                    </div>
                    <div className="mt-1 text-sm font-medium">Jarvis-style assistant shell</div>
                  </div>
                  <div
                    className="flex items-center gap-1.5 rounded-full border px-2 py-1 text-[11px]"
                    style={{
                      background: voiceTone.background,
                      color: voiceTone.color,
                      borderColor: voiceTone.borderColor,
                    }}
                  >
                    <Mic size={11} />
                    {voiceTone.label}
                  </div>
                </div>

                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => runBriefingSequence("core")}
                    className="rounded-full border px-3 py-1.5 text-xs font-medium transition-colors"
                    style={{
                      borderColor: voiceTone.borderColor,
                      background: voiceTone.background,
                      color: voiceTone.color,
                    }}
                  >
                    Tap to brief
                  </button>
                  <button
                    type="button"
                    onClick={startListening}
                    className="rounded-full border px-3 py-1.5 text-xs font-medium transition-colors"
                    style={{
                      borderColor: "rgba(34,211,238,0.24)",
                      background: "rgba(34,211,238,0.08)",
                      color: "#8BE9F8",
                    }}
                  >
                    Start listening
                  </button>
                  <button
                    type="button"
                    onClick={() => setTranscriptOpen((current) => !current)}
                    className="rounded-full border px-3 py-1.5 text-xs font-medium transition-colors"
                    style={{
                      borderColor: "rgba(255,255,255,0.08)",
                      background: "rgba(255,255,255,0.03)",
                      color: "var(--text-secondary)",
                    }}
                  >
                    {transcriptOpen ? "Hide transcript" : "Show transcript"}
                  </button>
                  <button
                    type="button"
                    onClick={stopVoiceSession}
                    className="rounded-full border px-3 py-1.5 text-xs font-medium transition-colors"
                    style={{
                      borderColor: "rgba(239,68,68,0.22)",
                      background: "rgba(239,68,68,0.08)",
                      color: "#F87171",
                    }}
                  >
                    Stop
                  </button>
                </div>

                <div className="mb-3 text-xs leading-6" style={{ color: "var(--text-tertiary)" }}>
                  {voiceCapabilities.tts && voiceCapabilities.stt
                    ? "Browser TTS and STT are available. Tap the mic, speak, then let Jarvis answer back out loud."
                    : voiceCapabilities.tts
                      ? "Browser TTS is available. Speech recognition is limited in this browser, but spoken brief playback works."
                      : "Voice playback and recognition depend on browser support. The transcript drawer still mirrors the interaction flow."}
                </div>

                <div className="mb-4 rounded-2xl border p-3" style={{ borderColor: "rgba(255,255,255,0.06)", background: "rgba(10,10,11,0.24)" }}>
                  <div className="mb-2 text-[11px] uppercase tracking-[0.18em]" style={{ color: "var(--text-tertiary)" }}>
                    Quick commands
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {quickCommandChips.map((command) => (
                      <button
                        key={command}
                        type="button"
                        onClick={() => triggerDockCommand(command)}
                        className="rounded-full border px-3 py-1.5 text-xs font-medium transition-colors"
                        style={{
                          borderColor: "rgba(255,255,255,0.08)",
                          background: "rgba(255,255,255,0.03)",
                          color: "var(--text-secondary)",
                        }}
                      >
                        {command}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-center py-4">
                  <button
                    type="button"
                    onClick={() => runBriefingSequence("core")}
                    className={`command-core-shell command-core-shell-${voiceState} command-core-button`}
                    aria-label="Tap the voice core to start a briefing"
                  >
                    <div className="command-core-pulse" />
                    <div className="command-core-ring command-core-ring-a" />
                    <div className="command-core-ring command-core-ring-b" />
                    <div className="command-core-ring command-core-ring-c" />
                    <div className="command-core-center">
                      <Bot size={30} />
                    </div>
                  </button>
                </div>

                <div className="mb-4 rounded-2xl border px-3 py-3" style={{ borderColor: voiceTone.borderColor, background: "rgba(10,10,11,0.24)" }}>
                  <div className="mb-2 flex items-center justify-between text-[11px] uppercase tracking-[0.18em]" style={{ color: "var(--text-tertiary)" }}>
                    <span>Voice activity</span>
                    <span>{briefingMode === "daily" ? "Morning brief" : "Weekly sweep"}</span>
                  </div>
                  <div className={`command-waveform command-waveform-${voiceState}`}>
                    {waveformBars.map((height, index) => (
                      <span
                        key={`${height}-${index}`}
                        className="command-wave-bar"
                        style={{
                          height: `${height}%`,
                          animationDelay: `${index * 90}ms`,
                        }}
                      />
                    ))}
                  </div>
                  <div className="mt-3 text-xs leading-6" style={{ color: "var(--text-secondary)" }}>
                    {liveTranscript || voiceNotice}
                  </div>
                </div>

                <div className="grid gap-2 sm:grid-cols-3">
                  {[
                    { label: "Wake word", value: wakePanelOpen ? "Armed" : "Standby" },
                    { label: "Briefings", value: briefingMode === "daily" ? "Daily" : "Weekly" },
                    { label: "Display", value: wallMode ? "Wall mode" : "Desk mode" },
                  ].map((item) => (
                    <div key={item.label} className="rounded-xl border p-3" style={{ borderColor: "rgba(255,255,255,0.06)", background: "rgba(10,10,11,0.24)" }}>
                      <div className="text-[11px] uppercase tracking-[0.18em]" style={{ color: "var(--text-tertiary)" }}>
                        {item.label}
                      </div>
                      <div className="mt-1 text-sm font-medium">{item.value}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div
                className="command-console rounded-[26px] border p-5"
                style={{
                  borderColor: "rgba(255,255,255,0.08)",
                  background: "linear-gradient(180deg, rgba(9, 12, 18, 0.95), rgba(7, 8, 10, 0.98))",
                }}
              >
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs uppercase tracking-[0.24em]" style={{ color: "#8BE9F8" }}>
                      Assistant console
                    </div>
                    <div className="mt-1 text-sm font-medium">Live narration and command state</div>
                  </div>
                  <div className="rounded-full border px-2 py-1 text-[11px]" style={{ borderColor: "rgba(139,233,248,0.18)", color: "#8BE9F8", background: "rgba(34,211,238,0.08)" }}>
                    Core online
                  </div>
                </div>

                <div className="mt-4 rounded-2xl border" style={{ borderColor: "rgba(255,255,255,0.06)", background: "rgba(10,10,11,0.28)" }}>
                  <div className="flex items-center justify-between gap-3 border-b px-4 py-3" style={{ borderColor: "rgba(255,255,255,0.06)" }}>
                    <div>
                      <div className="text-xs uppercase tracking-[0.22em]" style={{ color: "#B6A8F9" }}>
                        Assistant views
                      </div>
                      <div className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
                        Switch between the short brief, spoken transcript, and raw command log.
                      </div>
                    </div>
                    <div className="command-console-tabs" role="tablist" aria-label="Assistant console views">
                      {consoleTabs.map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={consoleView === tab.id}
                          onClick={() => setConsoleView(tab.id)}
                          className={`command-console-tab ${consoleView === tab.id ? "command-console-tab-active" : ""}`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="px-4 py-4">
                    {consoleView === "summary" && (
                      <div className="space-y-4">
                        <div className="rounded-xl border px-4 py-3 text-sm leading-7" style={{ borderColor: "rgba(139,233,248,0.12)", background: "rgba(18,23,31,0.72)", color: "#C8F5FF" }}>
                          {briefingNarration}
                        </div>
                        <div className="grid gap-3 sm:grid-cols-3">
                          {consoleSummaryCards.map((card) => (
                            <div key={card.label} className="rounded-xl border p-3" style={{ borderColor: "rgba(255,255,255,0.06)", background: "rgba(255,255,255,0.03)" }}>
                              <div className="text-[11px] uppercase tracking-[0.16em]" style={{ color: "var(--text-tertiary)" }}>
                                {card.label}
                              </div>
                              <div className="mt-1 text-sm font-medium">{card.value}</div>
                              <div className="mt-2 text-xs leading-5" style={{ color: "var(--text-secondary)" }}>
                                {card.detail}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {consoleView === "transcript" && (
                      <div className="space-y-3 command-console-scroll">
                        {transcriptEntries.map((entry) => (
                          <div
                            key={entry.id}
                            className={`command-transcript-entry ${entry.speaker === "system" ? "command-transcript-system" : "command-transcript-user"}`}
                          >
                            <div className="mb-1 flex items-center justify-between gap-3 text-[11px] uppercase tracking-[0.16em]" style={{ color: "var(--text-tertiary)" }}>
                              <span>{entry.speaker === "system" ? "Jarvis" : "You"}</span>
                              <span>{formatDate(entry.timestamp)}</span>
                            </div>
                            <div className="text-sm leading-6">{entry.text}</div>
                          </div>
                        ))}
                      </div>
                    )}

                    {consoleView === "log" && (
                      <div className="space-y-2 font-mono text-[12px] leading-6 command-console-scroll">
                        {assistantConsoleLines.map((line, index) => (
                          <div key={`${line}-${index}`} className="rounded-lg border px-3 py-2" style={{ borderColor: "rgba(255,255,255,0.05)", color: "#C8F5FF", background: "rgba(18, 23, 31, 0.88)" }}>
                            <span style={{ color: "#5CDEFF" }}>{">_"}</span> {line}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div
                className="rounded-[26px] border p-5"
                style={{
                  borderColor: "rgba(255,255,255,0.08)",
                  background: "rgba(255,255,255,0.03)",
                }}
              >
                <div className="mb-4 flex items-center gap-2">
                  <Wand2 size={15} style={{ color: "#B6A8F9" }} />
                  <h2 className="text-sm font-semibold">On your mind</h2>
                </div>

                <div className="space-y-3">
                  {focusProjects.length > 0 ? (
                    focusProjects.map((project) => (
                      <Link
                        key={project.id}
                        href={`/projects/${project.slug}`}
                        className="block rounded-xl border p-3 transition-colors hover:border-[var(--border)] hover:bg-[rgba(255,255,255,0.03)]"
                        style={{ borderColor: "rgba(255,255,255,0.06)" }}
                      >
                        <div className="mb-1.5 flex items-center gap-2">
                          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: project.color }} />
                          <span className="text-sm font-medium">{project.name}</span>
                        </div>
                        <p className="mb-2 text-sm leading-6" style={{ color: "var(--text-secondary)" }}>
                          {project.currentFocus?.trim() || "No focus summary yet."}
                        </p>
                        <p className="text-xs" style={{ color: "#B6A8F9" }}>
                          Next: {project.nextAction?.trim() || "Add a capture to generate the next action."}
                        </p>
                      </Link>
                    ))
                  ) : (
                    <div className="rounded-xl border p-4 text-sm" style={{ borderColor: "rgba(255,255,255,0.06)", color: "var(--text-secondary)" }}>
                      No mission briefs yet. Open a project and paste a transcript or screenshot to start generating context.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className={lowerGridClass}>
          <div className="space-y-6">
            <div id="priority-queue" className="command-surface rounded-2xl border p-5" style={{ background: "var(--bg-secondary)", borderColor: "var(--border-subtle)" }}>
              <div className="mb-4 flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold">Priority queue</h2>
                  <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
                    The most important open work across your projects.
                  </p>
                </div>
                <div className="text-xs" style={{ color: "var(--text-tertiary)" }}>
                  {counts.completed} done so far
                </div>
              </div>

              {priorityQueue.length > 0 ? (
                <div className="space-y-3">
                  {priorityQueue.map((task) => (
                    <Link
                      key={task.id}
                      href={task.projectSlug ? `/projects/${task.projectSlug}` : "/"}
                      className="block rounded-xl border p-4 transition-colors hover:border-[var(--border)] hover:bg-[var(--bg-tertiary)]"
                      style={{ borderColor: "var(--border-subtle)", background: "rgba(255,255,255,0.01)" }}
                    >
                      <div className="mb-2 flex items-start justify-between gap-3">
                        <div>
                          <div className="mb-1 flex items-center gap-2">
                            <span className="rounded-full border px-2 py-0.5 text-[11px]" style={statusTone(task.status)}>
                              {statusLabel(task.status)}
                            </span>
                            <span className="text-[11px]" style={{ color: priorityTone(task.priority) }}>
                              {priorityLabel(task.priority)}
                            </span>
                            {task.assignee === "ai" && (
                              <span className="rounded-full px-2 py-0.5 text-[11px]" style={{ background: "rgba(14,165,233,0.12)", color: "#38BDF8" }}>
                                AI
                              </span>
                            )}
                          </div>
                          <h3 className="text-sm font-medium leading-6">{task.title}</h3>
                        </div>

                        <ArrowRight size={15} style={{ color: "var(--text-tertiary)" }} />
                      </div>

                      <div className="flex items-center gap-2 text-xs" style={{ color: "var(--text-tertiary)" }}>
                        {task.projectName && (
                          <span className="flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-sm" style={{ background: task.projectColor || "var(--accent)" }} />
                            {task.projectName}
                          </span>
                        )}
                        <span>•</span>
                        <span>Updated {formatDate(task.updatedAt)}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border px-4 py-8 text-center text-sm" style={{ borderColor: "var(--border-subtle)", color: "var(--text-tertiary)" }}>
                  No open tasks yet. Create a project, save a capture, and turn it into work.
                </div>
              )}
            </div>

            <div id="recent-captures" className="command-surface rounded-2xl border p-5" style={{ background: "var(--bg-secondary)", borderColor: "var(--border-subtle)" }}>
              <div className="mb-4 flex items-center gap-2">
                <Clock3 size={15} style={{ color: "var(--accent)" }} />
                <h2 className="text-base font-semibold">Recent captures</h2>
              </div>

              {recentCaptures.length > 0 ? (
                <div className="space-y-3">
                  {recentCaptures.map((capture) => (
                    <Link
                      key={capture.id}
                      href={capture.projectSlug ? `/projects/${capture.projectSlug}` : "/"}
                      className="block rounded-xl border p-4 transition-colors hover:border-[var(--border)] hover:bg-[var(--bg-tertiary)]"
                      style={{ borderColor: "var(--border-subtle)" }}
                    >
                      <div className="mb-1.5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          {capture.projectColor && <span className="h-2.5 w-2.5 rounded-sm" style={{ background: capture.projectColor }} />}
                          <span className="text-sm font-medium">{capture.title}</span>
                        </div>
                        <span className="text-xs uppercase tracking-wide" style={{ color: "var(--text-tertiary)" }}>
                          {capture.sourceType}
                        </span>
                      </div>
                      <p className="text-sm leading-6" style={{ color: "var(--text-secondary)" }}>
                        {capture.summary?.trim() || "Capture saved and ready for review."}
                      </p>
                      <div className="mt-2 text-xs" style={{ color: "var(--text-tertiary)" }}>
                        {capture.projectName || "Unassigned project"} • {formatDate(capture.createdAt)}
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border px-4 py-8 text-center text-sm" style={{ borderColor: "var(--border-subtle)", color: "var(--text-tertiary)" }}>
                  No captures yet. Add a screenshot or transcript to start building memory.
                </div>
              )}
            </div>
          </div>

          <div className="space-y-6">
            <div id="build-gallery" className="command-surface rounded-2xl border p-5" style={{ background: "var(--bg-secondary)", borderColor: "var(--border-subtle)" }}>
              <div className="mb-4 flex items-center gap-2">
                <Sparkles size={15} style={{ color: "#22D3EE" }} />
                <h2 className="text-base font-semibold">Build gallery</h2>
              </div>

              {buildGalleryItems.length > 0 ? (
                <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-1">
                  {buildGalleryItems.map((item) => (
                    <Link
                      key={item.id}
                      href={item.href}
                      className="rounded-2xl border p-4 transition-colors hover:border-[var(--border)] hover:bg-[var(--bg-tertiary)]"
                      style={{ borderColor: "var(--border-subtle)" }}
                    >
                      <div
                        className="mb-3 h-24 rounded-xl border"
                        style={{
                          borderColor: "rgba(255,255,255,0.06)",
                          background: `radial-gradient(circle at top left, ${item.accent}33, transparent 38%), linear-gradient(135deg, rgba(255,255,255,0.05), rgba(255,255,255,0.015))`,
                        }}
                      >
                        <div className="flex h-full items-end justify-between p-3 text-[11px] uppercase tracking-[0.18em]" style={{ color: "rgba(237,237,239,0.88)" }}>
                          <span>{item.status}</span>
                          <span style={{ color: "var(--text-tertiary)" }}>Preview</span>
                        </div>
                      </div>
                      <div className="text-sm font-medium">{item.title}</div>
                      <div className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
                        {item.subtitle}
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border p-4 text-sm" style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }}>
                  No builds yet. Turn a capture into a task to populate the gallery.
                </div>
              )}
            </div>

            <div id="launchpad" className="command-surface rounded-2xl border p-5" style={{ background: "var(--bg-secondary)", borderColor: "var(--border-subtle)" }}>
              <div className="mb-4 flex items-center gap-2">
                <Terminal size={15} style={{ color: "var(--accent)" }} />
                <h2 className="text-base font-semibold">Launchpad</h2>
              </div>

              <div className="grid gap-3">
                {launchpadItems.map((item) => (
                  <Link
                    key={item.title}
                    href={item.href}
                    className="rounded-xl border p-4 transition-colors hover:border-[var(--border)] hover:bg-[var(--bg-tertiary)]"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    <div className="mb-1 flex items-center justify-between gap-3">
                      <span className="text-sm font-medium">{item.title}</span>
                      <ArrowRight size={14} style={{ color: "var(--text-tertiary)" }} />
                    </div>
                    <p className="text-sm leading-6" style={{ color: "var(--text-secondary)" }}>
                      {item.description}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <div className={wallMode ? "space-y-4" : "space-y-6 xl:col-span-2 2xl:col-span-1"}>
            <div className="command-surface rounded-2xl border p-5" style={{ background: "var(--bg-secondary)", borderColor: "var(--border-subtle)" }}>
              <div className="mb-4 flex items-center gap-2">
                <CheckCircle2 size={15} style={{ color: "var(--accent)" }} />
                <h2 className="text-base font-semibold">System pulse</h2>
              </div>

              <div className="space-y-3 text-sm">
                <div className="rounded-xl border p-3" style={{ borderColor: "var(--border-subtle)", background: "var(--bg-tertiary)" }}>
                  <div className="mb-1" style={{ color: "var(--text-tertiary)" }}>Projects with fresh context</div>
                  <div className="font-medium">{counts.withFreshContext} of {counts.projects}</div>
                </div>
                <div className="rounded-xl border p-3" style={{ borderColor: "var(--border-subtle)", background: "var(--bg-tertiary)" }}>
                  <div className="mb-1" style={{ color: "var(--text-tertiary)" }}>Tasks currently moving</div>
                  <div className="font-medium">{counts.inProgress} in progress</div>
                </div>
                <div className="rounded-xl border p-3" style={{ borderColor: "var(--border-subtle)", background: "var(--bg-tertiary)" }}>
                  <div className="mb-1" style={{ color: "var(--text-tertiary)" }}>Most recent checkpoint</div>
                  <div className="font-medium">{recentCaptures[0] ? formatDate(recentCaptures[0].createdAt) : "No captures yet"}</div>
                </div>
              </div>
            </div>

            <div className="command-surface rounded-2xl border p-5" style={{ background: "var(--bg-secondary)", borderColor: "var(--border-subtle)" }}>
              <div className="mb-4 flex items-center gap-2">
                <Radio size={15} style={{ color: "#22D3EE" }} />
                <h2 className="text-base font-semibold">Signals</h2>
              </div>

              <div className="space-y-3">
                {signalItems.length > 0 ? (
                  signalItems.map((item) => (
                    <div key={item.title} className="rounded-xl border p-3" style={{ borderColor: "var(--border-subtle)", background: "var(--bg-tertiary)" }}>
                      <div className="text-sm font-medium">{item.title}</div>
                      <div className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
                        {item.detail}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="rounded-xl border p-4 text-sm" style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }}>
                    No live signals yet. Save a capture or task to populate the command feed.
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        <div className={`command-wake-panel ${wakePanelOpen ? "command-wake-panel-open" : "command-wake-panel-closed"}`} aria-hidden={!wakePanelOpen}>
          <div className="command-wake-panel-header">
            <div>
              <div className="text-xs uppercase tracking-[0.24em]" style={{ color: "#8BE9F8" }}>
                Jarvis dock
              </div>
              <div className="mt-1 text-sm font-medium">Quick actions and live command</div>
            </div>
            <button type="button" onClick={() => setWakePanelOpen(false)} className="command-wake-panel-close" aria-label="Close Jarvis dock">
              <X size={16} />
            </button>
          </div>

          <div className="mt-4 flex items-center justify-between gap-3">
            <div className="rounded-full border px-2.5 py-1 text-[11px]" style={{ borderColor: voiceTone.borderColor, background: voiceTone.background, color: voiceTone.color }}>
              {voiceTone.label}
            </div>
            <div className="text-xs" style={{ color: "var(--text-tertiary)" }}>
              {voiceCapabilities.tts ? "TTS ready" : "TTS offline"} • {voiceCapabilities.stt ? "Mic ready" : "Mic limited"}
            </div>
          </div>

          <div className="mt-4 rounded-2xl border p-3" style={{ borderColor: "rgba(255,255,255,0.06)", background: "rgba(10,10,11,0.3)" }}>
            <div className="mb-2 flex items-center gap-2 text-xs uppercase tracking-[0.18em]" style={{ color: "var(--text-tertiary)" }}>
              <AudioLines size={13} style={{ color: "#B6A8F9" }} />
              Live command
            </div>
            <div className="text-sm leading-6">{liveTranscript || lastCommand}</div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => runBriefingSequence("orb")} className="command-wake-chip command-wake-chip-primary">
              <Volume2 size={14} />
              Speak brief
            </button>
            <button type="button" onClick={startListening} className="command-wake-chip command-wake-chip-secondary">
              <Mic size={14} />
              Listen
            </button>
            <button type="button" onClick={() => setTranscriptOpen((current) => !current)} className="command-wake-chip command-wake-chip-neutral">
              <AudioLines size={14} />
              {transcriptOpen ? "Hide log" : "Show log"}
            </button>
            <button type="button" onClick={stopVoiceSession} className="command-wake-chip command-wake-chip-danger">
              <MicOff size={14} />
              Stop
            </button>
          </div>

          <div className="mt-4 rounded-2xl border p-3" style={{ borderColor: "rgba(255,255,255,0.06)", background: "rgba(18,23,31,0.88)" }}>
            <div className="mb-2 text-xs uppercase tracking-[0.18em]" style={{ color: "var(--text-tertiary)" }}>
              Try saying
            </div>
            <div className="flex flex-wrap gap-2">
              {[...quickCommandChips, "Open mission control", "Show builds"].map((command) => (
                <button
                  key={command}
                  type="button"
                  onClick={() => triggerDockCommand(command)}
                  className="rounded-full border px-3 py-1.5 text-xs font-medium transition-colors"
                  style={{
                    borderColor: "rgba(255,255,255,0.08)",
                    background: "rgba(255,255,255,0.03)",
                    color: "var(--text-secondary)",
                  }}
                >
                  {command}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={toggleWakePanel}
          className={`command-wake-orb command-wake-orb-${voiceState} ${wakePanelOpen ? "command-wake-orb-open" : ""}`}
          aria-label="Wake Jarvis orb"
        >
          <span className="command-wake-orb-ring" />
          <span className="command-wake-orb-core">
            <Mic size={18} />
          </span>
          <span className="command-wake-orb-label">{wakePanelOpen ? "Hide Jarvis" : "Wake Jarvis"}</span>
        </button>
      </div>
    </div>
  );
}
