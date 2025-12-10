import { SignIn } from "@clerk/nextjs";

export default function Page() {
    return (
        <div className="flex items-center justify-center min-h-screen bg-[#0a0a0a]">
            <SignIn appearance={{
                elements: {
                    formButtonPrimary: 'bg-blue-600 hover:bg-blue-700 text-sm normal-case',
                    card: 'bg-gray-900 border border-white/10'
                }
            }} />
        </div>
    );
}
