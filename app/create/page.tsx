"use client";

import { useState } from "react";
import { useUser } from "@clerk/nextjs";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useRouter } from "next/navigation";

export default function CreateProject() {
    const { user } = useUser();
    const createProject = useMutation(api.projects.create);
    const generateUploadUrl = useMutation(api.projects.generateUploadUrl);
    const router = useRouter();

    interface Teammate {
        name: string;
        role: string;
        personality: string;
        voiceSample: File | null;
        photo: File | null;
    }

    // State
    const [step, setStep] = useState(1); // 1-4
    const [githubUrl, setGithubUrl] = useState("");
    const [description, setDescription] = useState("");
    const [numberOfTeammates, setNumberOfTeammates] = useState(1);
    const [teammates, setTeammates] = useState<Teammate[]>([
        {
            name: "",
            role: "",
            personality: "enthusiastic",
            voiceSample: null,
            photo: null,
        },
    ]);
    const [videoSettings, setVideoSettings] = useState<{
        length: 2 | 3 | 5;
        tone: "corporate" | "casual" | "technical" | "enthusiastic";
        targetAudience: string;
        includeSubtitles: boolean;
        includeBRoll: boolean;
        includeCharts: boolean;
    }>({
        length: 3,
        tone: "corporate",
        targetAudience: "investors",
        includeSubtitles: true,
        includeBRoll: true,
        includeCharts: false,
    });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [screenshots, setScreenshots] = useState<any[]>([]);
    const [processing, setProcessing] = useState(false);

    // Helper to upload file to Convex
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const uploadFile = async (file: any) => {
        if (!file) return null;
        const postUrl = await generateUploadUrl();
        const result = await fetch(postUrl, {
            method: "POST",
            headers: { "Content-Type": file.type },
            body: file,
        });
        const { storageId } = await result.json();
        return storageId;
    };

    // Update teammate
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const updateTeammate = (index: number, field: keyof Teammate, value: any) => {
        const updated = [...teammates];
        // @ts-ignore
        updated[index][field] = value;
        setTeammates(updated);
    };

    // Handle submission
    const handleSubmit = async () => {
        if (!user) return;
        setProcessing(true);

        try {
            // Upload all files to Convex storage
            const teammatesWithIds = await Promise.all(
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                teammates.map(async (t: any) => ({
                    name: t.name,
                    role: t.role,
                    personality: t.personality,
                    voiceSampleId: await uploadFile(t.voiceSample),
                    photoId: await uploadFile(t.photo),
                }))
            );

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const screenshotIds = await Promise.all(screenshots.map((s: any) => uploadFile(s)));

            // Create project
            const projectId = await createProject({
                githubUrl,
                description,
                numberOfTeammates,
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                teammates: teammatesWithIds as any,
                videoSettings,
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                screenshotIds: screenshotIds as any,
                userId: user.id,
            });

            // 2. Trigger Node.js Backend (Fire and Forget)
            fetch('/api/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    projectId,
                    githubUrl,
                    description,
                    numberOfTeammates,
                    teammates: teammatesWithIds,
                    videoSettings,
                    assets: { screenshotIds }
                })
            }).catch(err => console.error("Failed to trigger generation:", err));

            // Redirect to status page
            router.push(`/project/${projectId}`);
        } catch (error) {
            console.error(error);
            alert("Error creating project");
        } finally {
            setProcessing(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#0a0a0a] text-white p-8">
            <div className="max-w-4xl mx-auto">
                <nav className="flex justify-between items-center mb-12">
                    <div className="text-xl font-bold tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-teal-400">PITCHCRAFT PRO</div>
                    <div className="text-sm text-gray-400">Step {step} of 4</div>
                </nav>

                <h1 className="text-4xl font-bold mb-2">Create Your Demo Video</h1>
                <p className="text-gray-400 mb-8">We'll analyze your code and generate a professional video in minutes.</p>

                {/* STEP INDICATOR */}
                <div className="flex justify-between mb-12 relative">
                    <div className="absolute top-5 left-0 right-0 h-0.5 bg-gray-800 -z-10" />
                    {["Project Info", "Team Setup", "Video Style", "Assets"].map(
                        (label, i) => (
                            <div
                                key={i}
                                className={`flex-1 text-center ${step >= i + 1 ? "text-blue-400 font-medium" : "text-gray-600"
                                    }`}
                            >
                                <div
                                    className={`w-10 h-10 rounded-full mx-auto mb-3 flex items-center justify-center border-2 transition-all ${step >= i + 1
                                        ? "bg-black border-blue-500 text-blue-400 shadow-[0_0_15px_rgba(59,130,246,0.5)]"
                                        : "bg-black border-gray-800 text-gray-600"
                                        }`}
                                >
                                    {i + 1}
                                </div>
                                <span className="text-sm">{label}</span>
                            </div>
                        )
                    )}
                </div>

                <div className="bg-gray-900/50 backdrop-blur-xl border border-white/10 rounded-2xl p-8 shadow-2xl">
                    {/* STEP 1: PROJECT INFO */}
                    {step === 1 && (
                        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">
                                    GitHub Repository URL
                                </label>
                                <input
                                    type="url"
                                    value={githubUrl}
                                    onChange={(e) => setGithubUrl(e.target.value)}
                                    placeholder="https://github.com/username/repo"
                                    className="w-full px-4 py-4 bg-black/50 border border-white/10 rounded-xl focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition text-white placeholder:text-gray-600"
                                />
                                <p className="text-xs text-gray-500 mt-2 flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full bg-green-500"></span>
                                    We'll analyze your entire codebase, not just the README
                                </p>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">
                                    Project Description (Optional)
                                </label>
                                <textarea
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    placeholder="Any additional context about your project..."
                                    className="w-full px-4 py-4 bg-black/50 border border-white/10 rounded-xl focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition h-32 text-white placeholder:text-gray-600 resize-none"
                                />
                            </div>

                            <button
                                onClick={() => setStep(2)}
                                disabled={!githubUrl}
                                className="w-full bg-gradient-to-r from-blue-600 to-teal-600 text-white py-4 rounded-xl font-bold hover:shadow-[0_0_20px_rgba(37,99,235,0.5)] transition disabled:opacity-50 disabled:shadow-none"
                            >
                                Next: Team Setup
                            </button>
                        </div>
                    )}

                    {/* STEP 2: TEAM SETUP */}
                    {step === 2 && (
                        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">
                                    Number of Team Members
                                </label>
                                <select
                                    value={numberOfTeammates}
                                    onChange={(e) => {
                                        const num = parseInt(e.target.value);
                                        setNumberOfTeammates(num);
                                        setTeammates(
                                            Array(num)
                                                .fill(null)
                                                .map(() => ({
                                                    name: "",
                                                    role: "",
                                                    personality: "enthusiastic",
                                                    voiceSample: null,
                                                    photo: null,
                                                }))
                                        );
                                    }}
                                    className="w-full px-4 py-4 bg-black/50 border border-white/10 rounded-xl focus:border-blue-500 outline-none text-white"
                                >
                                    <option value={1}>1 Person (Solo narration)</option>
                                    <option value={2}>2 People (Conversation)</option>
                                    <option value={3}>3 People (Panel discussion)</option>
                                </select>
                            </div>

                            {teammates.map((teammate, index) => (
                                <div
                                    key={index}
                                    className="border border-white/10 bg-white/5 rounded-xl p-6 space-y-4"
                                >
                                    <div className="flex items-center gap-3 mb-2">
                                        <div className="w-8 h-8 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold border border-blue-500/30">{index + 1}</div>
                                        <h3 className="font-bold text-lg text-white">Teammate {index + 1}</h3>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-xs font-medium text-gray-400 mb-1">Name</label>
                                            <input
                                                type="text"
                                                value={teammate.name}
                                                onChange={(e) =>
                                                    updateTeammate(index, "name", e.target.value)
                                                }
                                                placeholder="John Doe"
                                                className="w-full px-3 py-3 bg-black/50 border border-white/10 rounded-lg focus:border-blue-500 outline-none text-white text-sm"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-xs font-medium text-gray-400 mb-1">Role</label>
                                            <input
                                                type="text"
                                                value={teammate.role}
                                                onChange={(e) =>
                                                    updateTeammate(index, "role", e.target.value)
                                                }
                                                placeholder="CTO"
                                                className="w-full px-3 py-3 bg-black/50 border border-white/10 rounded-lg focus:border-blue-500 outline-none text-white text-sm"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-medium text-gray-400 mb-1">
                                            Personality
                                        </label>
                                        <select
                                            value={teammate.personality}
                                            onChange={(e) =>
                                                updateTeammate(index, "personality", e.target.value)
                                            }
                                            className="w-full px-3 py-3 bg-black/50 border border-white/10 rounded-lg focus:border-blue-500 outline-none text-white text-sm"
                                        >
                                            <option value="enthusiastic">Enthusiastic & Energetic</option>
                                            <option value="professional">Professional & Corporate</option>
                                            <option value="technical">Technical & Detail-oriented</option>
                                            <option value="casual">Casual & Friendly</option>
                                        </select>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-xs font-medium text-gray-400 mb-1">
                                                Voice Sample
                                            </label>
                                            <label className="flex flex-col items-center justify-center w-full h-20 border border-dashed border-gray-600 rounded-lg cursor-pointer hover:bg-white/5 transition">
                                                <span className="text-xs text-gray-400">{teammate.voiceSample ? teammate.voiceSample.name : "Upload Audio"}</span>
                                                <input
                                                    type="file"
                                                    accept="audio/*"
                                                    onChange={(e) =>
                                                        updateTeammate(
                                                            index,
                                                            "voiceSample",
                                                            e.target.files ? e.target.files[0] : null
                                                        )
                                                    }
                                                    className="hidden"
                                                />
                                            </label>
                                        </div>

                                        <div>
                                            <label className="block text-xs font-medium text-gray-400 mb-1">
                                                Photo
                                            </label>
                                            <label className="flex flex-col items-center justify-center w-full h-20 border border-dashed border-gray-600 rounded-lg cursor-pointer hover:bg-white/5 transition">
                                                <span className="text-xs text-gray-400">{teammate.photo ? teammate.photo.name : "Upload Photo"}</span>
                                                <input
                                                    type="file"
                                                    accept="image/*"
                                                    onChange={(e) =>
                                                        updateTeammate(
                                                            index,
                                                            "photo",
                                                            e.target.files ? e.target.files[0] : null
                                                        )
                                                    }
                                                    className="hidden"
                                                />
                                            </label>
                                        </div>
                                    </div>
                                </div>
                            ))}

                            <div className="flex gap-4">
                                <button
                                    onClick={() => setStep(1)}
                                    className="flex-1 px-6 py-4 rounded-xl font-bold border border-white/10 hover:bg-white/5 transition text-gray-300"
                                >
                                    Back
                                </button>
                                <button
                                    onClick={() => setStep(3)}
                                    disabled={teammates.some(
                                        (t) => !t.name || !t.role || !t.voiceSample || !t.photo
                                    )}
                                    className="flex-1 bg-white text-black py-4 rounded-xl font-bold hover:bg-gray-200 transition disabled:opacity-50"
                                >
                                    Next: Video Style
                                </button>
                            </div>
                        </div>
                    )}

                    {/* STEP 3: VIDEO STYLE */}
                    {step === 3 && (
                        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-3">Video Length</label>
                                <div className="grid grid-cols-3 gap-4">
                                    {[2, 3, 5].map((length) => (
                                        <button
                                            key={length}
                                            // eslint-disable-next-line @typescript-eslint/no-explicit-any
                                            onClick={() => setVideoSettings({ ...videoSettings, length: length as any })}
                                            className={`py-4 rounded-xl font-bold border transition-all ${videoSettings.length === length
                                                ? "bg-blue-600 border-blue-500 text-white shadow-[0_0_15px_rgba(37,99,235,0.3)]"
                                                : "bg-black/50 border-white/10 text-gray-400 hover:border-white/30"
                                                }`}
                                        >
                                            {length} min
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-3">Tone & Style</label>
                                <div className="grid grid-cols-2 gap-4">
                                    {[
                                        {
                                            value: "corporate",
                                            label: "Corporate Pro",
                                            desc: "Polished, serious, boardroom-ready",
                                        },
                                        {
                                            value: "casual",
                                            label: "Casual Startup",
                                            desc: "Friendly, approachable, chill",
                                        },
                                        {
                                            value: "technical",
                                            label: "Deep Tech",
                                            desc: "Code-heavy, detailed explanations",
                                        },
                                        {
                                            value: "enthusiastic",
                                            label: "High Energy",
                                            desc: "Exciting, sales-focused, persuasive",
                                        },
                                    ].map((tone) => (
                                        <button
                                            key={tone.value}
                                            // eslint-disable-next-line @typescript-eslint/no-explicit-any
                                            onClick={() => setVideoSettings({ ...videoSettings, tone: tone.value as any })}
                                            className={`p-4 rounded-xl border text-left transition-all ${videoSettings.tone === tone.value
                                                ? "bg-blue-900/20 border-blue-500/50 text-white"
                                                : "bg-black/50 border-white/10 text-gray-400 hover:border-white/30"
                                                }`}
                                        >
                                            <div className="font-bold">{tone.label}</div>
                                            <div className="text-xs text-gray-500 mt-1">{tone.desc}</div>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">Target Audience</label>
                                <input
                                    type="text"
                                    value={videoSettings.targetAudience}
                                    onChange={(e) =>
                                        setVideoSettings({
                                            ...videoSettings,
                                            targetAudience: e.target.value,
                                        })
                                    }
                                    placeholder="Investors, Developer Community..."
                                    className="w-full px-4 py-4 bg-black/50 border border-white/10 rounded-xl focus:border-blue-500 outline-none text-white placeholder:text-gray-600"
                                />
                            </div>

                            <div className="flex gap-4">
                                <button
                                    onClick={() => setStep(2)}
                                    className="flex-1 px-6 py-4 rounded-xl font-bold border border-white/10 hover:bg-white/5 transition text-gray-300"
                                >
                                    Back
                                </button>
                                <button
                                    onClick={() => setStep(4)}
                                    className="flex-1 bg-white text-black py-4 rounded-xl font-bold hover:bg-gray-200 transition"
                                >
                                    Next: Assets
                                </button>
                            </div>
                        </div>
                    )}

                    {/* STEP 4: ASSETS */}
                    {step === 4 && (
                        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">
                                    Product Screenshots
                                </label>
                                <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-700 bg-black/30 rounded-xl cursor-pointer hover:border-blue-500/50 hover:bg-blue-500/5 transition group">
                                    <div className="text-gray-400 group-hover:text-blue-400 font-medium">Click to Upload Screenshots</div>
                                    <div className="text-xs text-gray-600 mt-1">1+ image recommended</div>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        multiple
                                        onChange={(e) =>
                                            setScreenshots(
                                                e.target.files ? Array.from(e.target.files) : []
                                            )
                                        }
                                        className="hidden"
                                    />
                                </label>

                                {screenshots.length > 0 && (
                                    <div className="mt-4 grid grid-cols-3 gap-4">
                                        {screenshots.map((file, i) => (
                                            <div key={i} className="relative aspect-video rounded-lg overflow-hidden border border-white/10">
                                                <img
                                                    src={URL.createObjectURL(file)}
                                                    alt={`Screenshot ${i + 1}`}
                                                    className="w-full h-full object-cover"
                                                />
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="p-6 bg-blue-900/10 border border-blue-500/20 rounded-xl">
                                <h3 className="font-bold text-blue-400 mb-2 text-sm">
                                    ✨ Pro Tip: Upload a Screen Recording
                                </h3>
                                <p className="text-xs text-gray-400 mb-4">
                                    For the most professional result, upload a raw screen recording of your user flow. We'll edit it perfectly.
                                </p>
                                <label className="block w-full text-center py-3 border border-blue-500/30 rounded-lg text-blue-400 text-sm font-bold cursor-pointer hover:bg-blue-500/10 transition">
                                    Upload Video File
                                    <input type="file" accept="video/*" className="hidden" />
                                </label>
                            </div>

                            <div className="flex gap-4 pt-4">
                                <button
                                    onClick={() => setStep(3)}
                                    className="flex-1 px-6 py-4 rounded-xl font-bold border border-white/10 hover:bg-white/5 transition text-gray-300"
                                >
                                    Back
                                </button>
                                <button
                                    onClick={handleSubmit}
                                    disabled={processing || screenshots.length < 1}
                                    className="flex-1 bg-gradient-to-r from-blue-600 to-teal-500 text-white py-4 rounded-xl font-bold hover:shadow-[0_0_30px_rgba(59,130,246,0.6)] transition disabled:opacity-50 disabled:shadow-none relative overflow-hidden"
                                >
                                    {processing ? (
                                        <div className="flex items-center justify-center gap-2">
                                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                            <span>Generating...</span>
                                        </div>
                                    ) : (
                                        "Generate Magic ✨"
                                    )}
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
