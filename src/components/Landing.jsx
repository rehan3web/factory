// import React from 'react';
// import { Link } from 'react-router-dom';
// import Lottie from 'lottie-react';
// import animationData from '../../public/Crypro animation.json';
// import { useWallet } from '../contexts/WalletContext';
// import { useTheme } from '../contexts/ThemeContext';
// import ThemeSwitcher from './ThemeSwitcher';

// const Landing = () => {
//     const { isConnected } = useWallet();
//     const { theme } = useTheme();

//     const features = [
//         {
//             title: 'ERC20 Standard Compliance',
//             description: 'All tokens created using Coin Factory adhere to the ERC20 standards, ensuring compatibility with ERC20 wallets across various devices.',
//             icon: 'verified',
//             color: 'blue',
//             theme: { bg: 'bg-blue-500/10', text: 'text-blue-500', glow: 'bg-blue-500/5' }
//         },
//         {
//             title: 'Mintable & Burnable',
//             description: 'Craft mintable and burnable ERC20 tokens effortlessly through your web browser. Token owners can generate additional tokens by minting them or reduce circulating supply by burning them.',
//             icon: 'local_fire_department',
//             color: 'orange',
//             theme: { bg: 'bg-orange-500/10', text: 'text-orange-500', glow: 'bg-orange-500/5' }
//         },
//         {
//             title: 'No coding required',
//             description: 'To create your own token you do not need technical knowledge of the Solidity language. The publishing process will take only 5 minutes. CoinFactory will do 100% of the programming work for you',
//             icon: 'code_off',
//             color: 'green',
//             theme: { bg: 'bg-green-500/10', text: 'text-green-500', glow: 'bg-green-500/5' }
//         },
//         {
//             title: 'Advanced Access Management',
//             description: 'Implement advanced access control mechanisms using Ownable and Role-Based features, allowing your team members to manage ERC20 token minting.',
//             icon: 'admin_panel_settings',
//             color: 'purple',
//             theme: { bg: 'bg-purple-500/10', text: 'text-purple-500', glow: 'bg-purple-500/5' }
//         },
//         {
//             title: 'Verified Source Code',
//             description: 'Rest assured with verified and audited code for top-tier security, featuring EtherScan\'s validation status.',
//             icon: 'fact_check',
//             color: 'cyan',
//             theme: { bg: 'bg-cyan-500/10', text: 'text-cyan-500', glow: 'bg-cyan-500/5' }
//         },
//         {
//             title: 'Low Cost Deployment',
//             description: 'Unlike most other ERC-20 token generators, the total gas cost to deploy a contract on CoinFactory is 10 times less.',
//             icon: 'savings',
//             color: 'rose',
//             theme: { bg: 'bg-rose-500/10', text: 'text-rose-500', glow: 'bg-rose-500/5' }
//         }
//     ];

//     const chains = [
//         { name: 'Ethereum', logo: 'https://cryptologos.cc/logos/ethereum-eth-logo.svg' },
//         { name: 'BNB Chain', logo: 'https://cryptologos.cc/logos/bnb-bnb-logo.svg' },
//         { name: 'Polygon', logo: 'https://cryptologos.cc/logos/polygon-matic-logo.svg' },
//         { name: 'Arbitrum', logo: 'https://cryptologos.cc/logos/arbitrum-arb-logo.svg' },
//         { name: 'Optimism', logo: 'https://cryptologos.cc/logos/optimism-ethereum-op-logo.svg' },
//         { name: 'Avalanche', logo: 'https://cryptologos.cc/logos/avalanche-avax-logo.svg' },
//     ];

//     return (
//         <div className="min-h-screen bg-background-light dark:bg-background-dark text-slate-900 dark:text-white transition-colors duration-300 font-display">
//             {/* Nav Header */}
//             <header className="sticky top-0 z-50 w-full bg-white/80 dark:bg-background-dark/80 backdrop-blur-md border-b border-gray-100 dark:border-border-dark px-6 py-4">
//                 <div className="max-w-7xl mx-auto flex items-center justify-between">
//                     <div className="flex items-center gap-4">
//                         <div className="size-8 text-primary">
//                             <svg className="w-full h-full" fill="none" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
//                                 <path d="M24 45.8096C19.6865 45.8096 15.4698 44.5305 11.8832 42.134C8.29667 39.7376 5.50128 36.3314 3.85056 32.3462C2.19985 28.361 1.76794 23.9758 2.60947 19.7452C3.451 15.5145 5.52816 11.6284 8.57829 8.5783C11.6284 5.52817 15.5145 3.45101 19.7452 2.60948C23.9758 1.76795 28.361 2.19986 32.3462 3.85057C36.3314 5.50129 39.7376 8.29668 42.134 11.8833C44.5305 15.4698 45.8096 19.6865 45.8096 24L24 24L24 45.8096Z" fill="currentColor"></path>
//                             </svg>
//                         </div>
//                         <h2 className="text-xl font-bold leading-tight tracking-tight">TokenForge</h2>
//                     </div>
//                     <div className="flex items-center gap-6">
//                         <nav className="hidden md:flex items-center gap-8 text-sm font-semibold text-gray-500 dark:text-text-muted">
//                             <a href="#features" className="hover:text-primary transition-colors">Features</a>
//                             <a href="#chains" className="hover:text-primary transition-colors">Chains</a>
//                         </nav>
//                         <div className="h-6 w-px bg-gray-200 dark:bg-border-dark hidden md:block"></div>
//                         <ThemeSwitcher />
//                         <Link to="/dashboard" className="px-6 py-2.5 bg-primary hover:bg-primary-hover text-white rounded-xl font-bold text-sm transition-all shadow-lg shadow-primary/25">
//                             Launch App
//                         </Link>
//                     </div>
//                 </div>
//             </header>

//             <main className="max-w-7xl mx-auto px-6 flex flex-col gap-32 py-20 pb-40">
//                 {/* Hero Section */}
//                 <section className="relative flex flex-col lg:flex-row items-center justify-between gap-12 min-h-[60vh]">
//                     <div className="flex-1 flex flex-col gap-8 text-center lg:text-left z-10">
//                         <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary border border-primary/20 self-center lg:self-start mb-2">
//                             <span className="relative flex h-2 w-2">
//                                 <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
//                                 <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
//                             </span>
//                             <span className="text-xs font-bold tracking-wider uppercase">Live on Mainnet</span>
//                         </div>
//                         <h1 className="text-6xl md:text-8xl font-black tracking-tighter leading-[1] text-gray-900 dark:text-white">
//                             The Ultimate <br />
//                             <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-purple-500 to-blue-500">Token Factory</span>
//                         </h1>
//                         <p className="text-2xl text-gray-500 dark:text-text-muted max-w-2xl leading-relaxed">
//                             Create, deploy, and manage professional ERC20 tokens in minutes. No coding required. Secure, verified, and cost-effective.
//                         </p>
//                         <div className="flex flex-col sm:flex-row items-center gap-4 mt-4 justify-center lg:justify-start">
//                             <Link to="/deploy" className="w-full sm:w-auto flex items-center justify-center gap-3 px-10 py-5 bg-primary hover:bg-primary-hover text-white rounded-2xl font-black text-xl transition-all shadow-2xl shadow-primary/30 hover:-translate-y-1">
//                                 <span className="material-symbols-outlined text-2xl">rocket_launch</span>
//                                 Create Your Token
//                             </Link>
//                             <Link to="/dashboard" className="w-full sm:w-auto flex items-center justify-center gap-3 px-10 py-5 bg-white dark:bg-surface-dark border border-gray-200 dark:border-border-dark text-gray-900 dark:text-white rounded-2xl font-black text-xl transition-all hover:bg-gray-50 dark:hover:bg-white/5">
//                                 <span className="material-symbols-outlined text-2xl">dashboard</span>
//                                 Dashboard
//                             </Link>
//                         </div>

//                     </div>
//                     <div className="flex-1 relative w-full max-w-2xl lg:max-w-none">
//                         <div className="absolute -inset-10 bg-gradient-to-r from-primary/30 to-blue-500/30 blur-[100px] opacity-40 rounded-full animate-pulse"></div>
//                         <div className="relative p-2 bg-gradient-to-br from-white/20 to-transparent dark:from-white/5 backdrop-blur-2xl rounded-[3rem] border border-white/20 shadow-2xl z-20 overflow-hidden group">
//                             <div className="absolute inset-0 bg-gradient-to-tr from-primary/20 via-transparent to-blue-500/20 opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
//                             <Lottie
//                                 animationData={animationData}
//                                 loop={true}
//                                 className="relative w-full h-auto rounded-[2.5rem] z-20 shadow-inner group-hover:scale-[1.02] transition-transform duration-700"
//                             />
//                         </div>
//                     </div>
//                 </section>

//                 {/* Chains Section */}
//                 <section id="chains" className="flex flex-col gap-16 text-center">
//                     <div className="flex flex-col gap-4">
//                         <h2 className="text-4xl md:text-5xl font-black text-gray-900 dark:text-white tracking-tight">Active Chains</h2>
//                         <p className="text-xl text-gray-500 dark:text-text-muted max-w-2xl mx-auto">Our goal is to provide extensive support for all major EVM networks and beyond.</p>
//                     </div>
//                     <div className="flex flex-wrap justify-center gap-12 items-center grayscale hover:grayscale-0 transition-all duration-700">
//                         {chains.map((chain) => (
//                             <div key={chain.name} className="flex flex-col items-center gap-4 group cursor-pointer">
//                                 <div className="w-20 h-20 p-5 bg-white dark:bg-surface-darker rounded-[2rem] border border-gray-100 dark:border-border-dark shadow-sm group-hover:shadow-2xl group-hover:shadow-primary/20 group-hover:-translate-y-2 transition-all duration-500 relative">
//                                     <div className="absolute inset-0 bg-primary/5 rounded-[2rem] opacity-0 group-hover:opacity-100 transition-opacity"></div>
//                                     <img src={chain.logo} alt={chain.name} className="w-full h-full object-contain relative z-10" />
//                                 </div>
//                                 <span className="text-sm font-black text-gray-400 group-hover:text-primary transition-colors tracking-widest uppercase">{chain.name}</span>
//                             </div>
//                         ))}
//                     </div>
//                 </section>

//                 {/* Features Section */}
//                 <section id="features" className="flex flex-col gap-20">
//                     <div className="flex flex-col gap-6 text-center max-w-3xl mx-auto">
//                         <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-500/10 text-blue-500 border border-blue-500/20 self-center">
//                             <span className="text-xs font-black tracking-widest uppercase">Ecosystem</span>
//                         </div>
//                         <h2 className="text-5xl md:text-6xl font-black text-gray-900 dark:text-white tracking-tight leading-[1.1]">Powerful Features for <span className="text-primary text-glow">Professional</span> Protocols</h2>
//                         <p className="text-xl text-gray-500 dark:text-text-muted">Everything you need to launch and manage your token economy at scale.</p>
//                     </div>
//                     <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
//                         {features.map((feature, index) => (
//                             <div key={index} className="flex flex-col p-10 bg-white dark:bg-surface-darker rounded-[2.5rem] border border-gray-200 dark:border-border-dark hover:border-primary/50 transition-all duration-500 group overflow-hidden relative shadow-xl hover:shadow-2xl hover:shadow-primary/5">
//                                 <div className={`absolute top-0 right-0 w-48 h-48 ${feature.theme.glow} blur-[80px] rounded-full -mr-24 -mt-24 group-hover:scale-150 transition-transform duration-1000`}></div>
//                                 <div className={`w-16 h-16 rounded-2xl ${feature.theme.bg} flex items-center justify-center mb-8 shadow-inner`}>
//                                     <span className={`material-symbols-outlined ${feature.theme.text} text-4xl`}>{feature.icon}</span>
//                                 </div>
//                                 <h3 className="text-2xl font-black text-gray-900 dark:text-white mb-4 group-hover:text-primary transition-colors">{feature.title}</h3>
//                                 <p className="text-lg text-gray-500 dark:text-text-muted leading-relaxed">{feature.description}</p>
//                             </div>
//                         ))}
//                     </div>
//                 </section>

//                 {/* Token Create Section */}
//                 <section className="bg-gradient-to-br from-primary via-purple-600 to-blue-600 rounded-[4rem] p-16 md:p-24 text-center relative overflow-hidden shadow-2xl shadow-primary/30 group">
//                     <div className="absolute top-0 left-0 w-full h-full opacity-[0.03] pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] group-hover:scale-110 transition-transform duration-[10s]"></div>
//                     <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-white/20 blur-[120px] rounded-full group-hover:scale-125 transition-transform duration-700"></div>
//                     <div className="absolute -top-24 -right-24 w-96 h-96 bg-blue-400/20 blur-[120px] rounded-full group-hover:scale-125 transition-transform duration-700"></div>

//                     <div className="relative z-10 max-w-4xl mx-auto flex flex-col gap-10">
//                         <h2 className="text-5xl md:text-7xl font-black text-white leading-[1] tracking-tighter">Create tokens in <br /> all-in-one Chain</h2>
//                         <p className="text-2xl text-white/80 font-medium">Support for Mainnet, Custom RPC, and Testnet. Deploy exactly where your project needs to be with high-performance infrastructure.</p>
//                         <div className="flex flex-wrap justify-center gap-6">
//                             <div className="px-8 py-3 bg-white/15 backdrop-blur-xl rounded-2xl border border-white/30 text-white font-black tracking-widest uppercase text-sm">Mainnet</div>
//                             <div className="px-8 py-3 bg-white/15 backdrop-blur-xl rounded-2xl border border-white/30 text-white font-black tracking-widest uppercase text-sm">Custom RPC</div>
//                             <div className="px-8 py-3 bg-white/15 backdrop-blur-xl rounded-2xl border border-white/30 text-white font-black tracking-widest uppercase text-sm">Testnet Support</div>
//                         </div>
//                         <Link to="/deploy" className="mt-6 self-center px-12 py-6 bg-white text-primary font-black text-2xl rounded-[2rem] hover:scale-105 active:scale-95 transition-all shadow-[0_20px_50px_rgba(255,255,255,0.3)] hover:shadow-white/50">
//                             Start Deploying Now
//                         </Link>
//                     </div>
//                 </section>
//             </main>

//             {/* Footer */}
//             <footer className="w-full bg-white dark:bg-background-dark border-t border-gray-100 dark:border-border-dark py-20 px-6">
//                 <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-16">
//                     <div className="col-span-1 md:col-span-2 flex flex-col gap-6">
//                         <div className="flex items-center gap-3">
//                             <div className="size-8 text-primary">
//                                 <svg className="w-full h-full" fill="none" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
//                                     <path d="M24 45.8096C19.6865 45.8096 15.4698 44.5305 11.8832 42.134C8.29667 39.7376 5.50128 36.3314 3.85056 32.3462C2.19985 28.361 1.76794 23.9758 2.60947 19.7452C3.451 15.5145 5.52816 11.6284 8.57829 8.5783C11.6284 5.52817 15.5145 3.45101 19.7452 2.60948C23.9758 1.76795 28.361 2.19986 32.3462 3.85057C36.3314 5.50129 39.7376 8.29668 42.134 11.8833C44.5305 15.4698 45.8096 19.6865 45.8096 24L24 24L24 45.8096Z" fill="currentColor"></path>
//                                 </svg>
//                             </div>
//                             <h2 className="text-2xl font-black tracking-tight">TokenForge</h2>
//                         </div>
//                         <p className="text-lg text-gray-500 dark:text-text-muted max-w-sm">
//                             The most advanced ERC20 token generator and management platform. Deploy with confidence.
//                         </p>
//                         <div className="flex gap-4">
//                             {[1, 2, 3, 4].map(i => (
//                                 <a key={i} href="#" className="w-12 h-12 rounded-xl bg-gray-50 dark:bg-surface-dark border border-gray-100 dark:border-border-dark flex items-center justify-center hover:bg-primary/10 hover:border-primary/20 hover:text-primary transition-all group">
//                                     <span className="material-symbols-outlined filled">public</span>
//                                 </a>
//                             ))}
//                         </div>
//                     </div>
//                     <div className="flex flex-col gap-6">
//                         <h4 className="font-black text-sm uppercase tracking-[0.2em] text-gray-400 dark:text-text-muted/60">Product</h4>
//                         <nav className="flex flex-col gap-4 font-bold text-gray-900 dark:text-white">
//                             <Link to="/deploy" className="hover:text-primary transition-colors">Tokenizer</Link>
//                             <Link to="/dashboard" className="hover:text-primary transition-colors">Management</Link>
//                             <Link to="/custom-deploy" className="hover:text-primary transition-colors">Developer API</Link>
//                         </nav>
//                     </div>
//                     <div className="flex flex-col gap-6">
//                         <h4 className="font-black text-sm uppercase tracking-[0.2em] text-gray-400 dark:text-text-muted/60">Company</h4>
//                         <nav className="flex flex-col gap-4 font-bold text-gray-900 dark:text-white">
//                             <a href="#" className="hover:text-primary transition-colors">Security Audit</a>
//                             <a href="#" className="hover:text-primary transition-colors">Terms of Service</a>
//                             <a href="#" className="hover:text-primary transition-colors">Privacy Policy</a>
//                         </nav>
//                     </div>
//                 </div>
//                 <div className="max-w-7xl mx-auto mt-20 pt-10 border-t border-gray-100 dark:border-border-dark flex flex-col md:flex-row justify-between items-center gap-6">
//                     <p className="text-sm text-gray-400 dark:text-text-muted/60 font-bold">© 2026 TokenForge. All rights reserved.</p>
//                     <div className="flex items-center gap-2 text-sm text-gray-400 dark:text-text-muted/60 font-bold">
//                         <span className="w-2 h-2 rounded-full bg-green-500"></span>
//                         Status: Operational
//                     </div>
//                 </div>
//             </footer>
//         </div>
//     );
// };

// export default Landing;
