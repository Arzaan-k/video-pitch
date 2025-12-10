"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useParams } from "next/navigation";
import { CheckCircleIcon, XCircleIcon, Loader2, RefreshCw } from "lucide-react";

const STEPS = [
    { id: "analyzing_codebase", label: "Analyzing Codebase", icon: "🔍", desc: "Parsing repository & architecture..." },
    { id: "generating_script", label: "Generating Script", icon: "📝", desc: "Writing the perfect pitch..." },
    { id: "cloning_voices", label: "Cloning Voices", icon: "🎙️", desc: "Synthesizing AI voice actors..." },
    { id: "generating_avatars", label: "Generating Avatars", icon: "👤", desc: "Animating digital presenters..." },
    { id: "assembling_video", label: "Assembling Video", icon: "🎬", desc: "Putting it all together..." },
];

export default function ProjectStatus() {
    const params = useParams();
    const projectId = params.id as string;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const project = useQuery(api.projects.get, { id: projectId as any });
    const [isRetrying, setIsRetrying] = useState(false);

    const handleRetry = async () => {
        if (!project) return;
        setIsRetrying(true);
        try {
            await fetch('/api/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    projectId: project._id,
                    githubUrl: project.githubUrl,
                    description: project.description,
                    numberOfTeammates: project.numberOfTeammates,
                    teammates: project.teammates,
                    videoSettings: project.videoSettings,
                    assets: { screenshotIds: project.screenshotIds || [] } // Map back to structure API expects
                })
            });
        } catch (error) {
            console.error("Retry failed:", error);
            alert("Retry failed to start. Please try again.");
        } finally {
            // We don't set isRetrying to false immediately to prevent double-clicks
            // The status update from the API will eventually trickle down
            setTimeout(() => setIsRetrying(false), 2000);
        }
    };

    if (!project) {
        return (
            <div className="flex h-screen items-center justify-center bg-[#0a0a0a] text-white">
                <div className="flex flex-col items-center gap-4">
                    <Loader2 className="h-10 w-10 animate-spin text-blue-500" />
                    <p className="text-gray-400">Loading project...</p>
                </div>
            </div>
        );
    }

    const currentStepIndex = STEPS.findIndex((s) => s.id === project.status);
    const isComplete = project.status === "complete";
    const isError = project.status === "error";

    // Calculate overall progress percentage roughly based on steps
    const progressPercent = isComplete ? 100 : Math.max(5, ((currentStepIndex + 1) / STEPS.length) * 100);

    return (
        <div className="min-h-screen bg-[#0a0a0a] text-white p-8">
            <nav className="flex justify-between items-center mb-12 max-w-6xl mx-auto">
                <div className="text-xl font-bold tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-teal-400">PITCHCRAFT PRO</div>
                <div className="text-sm text-gray-400">Project ID: {projectId.slice(0, 8)}</div>
            </nav>

            <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16">

                {/* LEFT COLUMN: STATUS TIMELINE */}
                <div>
                    <h1 className="text-3xl font-bold mb-2">{project.projectName || "Demo Video Project"}</h1>
                    <p className="text-gray-400 mb-8">Generated from your codebase</p>

                    <div className="bg-gray-900/50 border border-white/10 rounded-2xl p-8 backdrop-blur-xl relative overflow-hidden">
                        {/* Status Header */}
                        <div className="flex items-center justify-between mb-8">
                            <h2 className="text-xl font-semibold">Production Pipeline</h2>
                            <div className="px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 text-xs font-bold border border-blue-500/20">
                                {isComplete ? "COMPLETED" : isError ? "FAILED" : "IN PROGRESS"}
                            </div>
                        </div>

                        {/* Progress Bar */}
                        <div className="w-full h-1 bg-gray-800 rounded-full mb-10 overflow-hidden">
                            <div
                                className="h-full bg-gradient-to-r from-blue-600 to-teal-400 transition-all duration-1000 ease-out"
                                style={{ width: `${progressPercent}%` }}
                            />
                        </div>

                        {/* Timeline */}
                        <div className="space-y-8 relative">
                            {/* Line */}
                            <div className="absolute left-[19px] top-2 bottom-4 w-0.5 bg-gray-800 -z-10" />

                            {STEPS.map((step, index) => {
                                const isActive = project.status === step.id;
                                const isPast = (currentStepIndex > -1 && index < currentStepIndex) || isComplete;

                                return (
                                    <div key={step.id} className="flex items-start gap-4 relative">
                                        {/* Icon Bubble */}
                                        <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 z-10 transition-all duration-500 ${isActive
                                            ? "bg-blue-900 border-blue-500 text-blue-400 shadow-[0_0_15px_rgba(59,130,246,0.5)] scale-110"
                                            : isPast
                                                ? "bg-green-900/20 border-green-500/50 text-green-400"
                                                : "bg-gray-900 border-gray-800 text-gray-600"
                                            }`}>
                                            {isPast ? <CheckCircleIcon className="w-5 h-5" /> : <span>{step.icon}</span>}
                                        </div>

                                        {/* Text */}
                                        <div className={`pt-1 transition-all duration-500 ${isActive ? "opacity-100 translate-x-1" : "opacity-50"}`}>
                                            <h3 className={`font-semibold text-lg ${isActive ? "text-white" : "text-gray-400"}`}>
                                                {step.label}
                                            </h3>
                                            <p className="text-sm text-gray-500">{step.desc}</p>
                                        </div>

                                        {/* Active Pulse Orb */}
                                        {isActive && (
                                            <div className="absolute left-[3px] top-[3px] w-8 h-8 rounded-full bg-blue-400/20 animate-ping -z-10" />
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* RIGHT COLUMN: VIDEO PREVIEW */}
                <div className="flex flex-col justify-center">
                    <div className="relative group">
                        {/* Glow Effect */}
                        <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-teal-600 rounded-2xl blur opacity-20 group-hover:opacity-40 transition duration-1000"></div>

                        <div className="relative aspect-video bg-black rounded-xl overflow-hidden border border-white/10 shadow-2xl flex items-center justify-center">
                            {isComplete && project.finalVideoUrl ? (
                                <video
                                    src={project.finalVideoUrl}
                                    controls
                                    autoPlay
                                    className="w-full h-full object-cover"
                                    poster={project.thumbnailUrl}
                                />
                            ) : (
                                <div className="text-center p-8">
                                    {isError ? (
                                        <div className="flex flex-col items-center text-red-500 gap-4">
                                            <XCircleIcon className="w-16 h-16" />
                                            <p className="font-bold">Generation Failed</p>
                                            <p className="text-sm text-gray-400 max-w-xs">{project.errorMessage}</p>
                                            <button
                                                onClick={handleRetry}
                                                disabled={isRetrying}
                                                className="mt-4 px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-full font-bold transition flex items-center gap-2 disabled:opacity-50"
                                            >
                                                <RefreshCw className={`w-4 h-4 ${isRetrying ? "animate-spin" : ""}`} />
                                                {isRetrying ? "Restarting..." : "Retry Generation"}
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="flex flex-col items-center gap-6">
                                            <div className="relative">
                                                <div className="w-16 h-16 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin"></div>
                                                <div className="absolute inset-0 flex items-center justify-center font-bold text-xs text-blue-500">AI</div>
                                            </div>
                                            <div>
                                                <p className="text-white font-medium mb-1">Generating Video...</p>
                                                <p className="text-xs text-gray-500">This usually takes about 2-3 minutes.</p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    {isComplete && (
                        <div className="mt-8 flex justify-center animate-in fade-in slide-in-from-bottom-8 duration-700">
                            <a
                                href={project.finalVideoUrl}
                                download
                                target="_blank"
                                className="px-8 py-4 bg-white text-black rounded-full font-bold hover:bg-gray-200 transition shadow-[0_0_20px_rgba(255,255,255,0.3)] flex items-center gap-2"
                            >
                                <span>Download Video</span>
                                <span>⬇️</span>
                            </a>
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
}
