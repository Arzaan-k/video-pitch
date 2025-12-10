import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-blue-900 to-black text-white">
      <div className="max-w-6xl mx-auto px-6 py-24">
        <nav className="flex justify-between items-center mb-20">
          <div className="text-2xl font-bold tracking-tighter">PITCHCRAFT PRO</div>
          <Link href="/sign-in" className="text-sm font-semibold hover:text-blue-300">
            Login
          </Link>
        </nav>

        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div>
            <div className="inline-block bg-blue-600/30 text-blue-300 px-4 py-1.5 rounded-full text-sm font-medium mb-6 border border-blue-500/30">
              New: AI Avatar Support 🚀
            </div>
            <h1 className="text-6xl font-bold leading-tight mb-6">
              Turn Code into <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-teal-400">
                Product Videos
              </span>
            </h1>
            <p className="text-xl text-gray-300 mb-8 max-w-lg">
              Upload your GitHub repo. We analyze the code, write the script, clone your voice, and generate a professional demo video with AI avatars.
            </p>
            <div className="flex gap-4">
              <Link
                href="/create"
                className="bg-white text-blue-900 px-8 py-4 rounded-lg font-bold flex items-center gap-2 hover:bg-gray-100 transition"
              >
                Create Demo <ArrowRightIcon className="w-5 h-5" />
              </Link>
              <Link
                href="#demo"
                className="px-8 py-4 rounded-lg font-bold border border-white/20 hover:bg-white/10 transition"
              >
                Watch Example
              </Link>
            </div>
          </div>

          <div className="relative">
            <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-teal-600 rounded-2xl blur opacity-30"></div>
            <div className="relative bg-gray-900 rounded-2xl border border-gray-800 overflow-hidden shadow-2xl aspect-video flex items-center justify-center group cursor-pointer">
              <div className="w-16 h-16 bg-white/10 rounded-full flex items-center justify-center backdrop-blur-sm group-hover:scale-110 transition duration-300">
                <div className="w-0 h-0 border-t-8 border-t-transparent border-l-[16px] border-l-white border-b-8 border-b-transparent ml-1"></div>
              </div>
              <div className="absolute bottom-4 left-4 right-4">
                <div className="bg-black/60 backdrop-blur-md p-3 rounded-lg border border-white/10 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-indigo-500 overflow-hidden">
                    <img src="https://ui-avatars.com/api/?name=AI&background=random" alt="Avatar" />
                  </div>
                  <div>
                    <div className="text-xs text-blue-300">AI GEN: CEO</div>
                    <div className="text-sm font-medium">"This entire video is generated from code."</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-32 border-t border-white/10 pt-16">
          <p className="text-center text-gray-500 text-sm">Powered by ElevenLabs, OpenAI, HeyGen, Shotstack, Convex & n8n</p>
        </div>
      </div>
    </div>
  );
}
