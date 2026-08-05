import { Archivo, Courier_Prime, Inter } from "next/font/google";

/**
 * Display — stand-in for pragmatica-extended 700.
 * Archivo is variable on both wght and wdth; we pull the wdth axis so the
 * theme can push it out to Expanded (125). See globals.css.
 */
export const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-archivo",
  display: "swap",
});

/** UI / body — stand-in for aktiv-grotesk 400. */
export const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

/** Accent — stand-in for courier-std 400. */
export const courierPrime = Courier_Prime({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-courier",
  display: "swap",
});

export const fontVariables = [
  archivo.variable,
  inter.variable,
  courierPrime.variable,
].join(" ");
