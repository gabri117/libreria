import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';

export default function Layout() {
    return (
        <div className="min-h-screen flex flex-col relative overflow-x-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
            <Navbar />
            <main className="flex-1 flex flex-col relative">
                <div className="max-w-full mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
                    <Outlet />
                </div>
            </main>
        </div>
    );
}
