import { Doto, Space_Grotesk, Space_Mono } from "next/font/google";

const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--desk-sans" });
const mono = Space_Mono({ subsets: ["latin"], weight: ["400", "700"], variable: "--desk-mono" });
const doto = Doto({ subsets: ["latin"], weight: ["700"], variable: "--desk-display" });

export const deskFonts = `${grotesk.variable} ${mono.variable} ${doto.variable}`;
