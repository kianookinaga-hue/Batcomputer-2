import { useState, useCallback } from "react";
import { TerminalCard } from "@/components/TerminalCard";
import { GlitchText } from "@/components/GlitchText";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Lock, Unlock, ArrowLeft, Power, RotateCcw, Copy } from "lucide-react";
import { Link } from "wouter";
import { useAppContext } from "@/App";

type CipherType = "caesar" | "rot13" | "atbash" | "vigenere" | "morse" | "binary" | "hex" | "base64" | "reverse";

const MORSE_CODE: Record<string, string> = {
  'A': '.-', 'B': '-...', 'C': '-.-.', 'D': '-..', 'E': '.', 'F': '..-.', 'G': '--.', 'H': '....', 'I': '..', 'J': '.---',
  'K': '-.-', 'L': '.-..', 'M': '--', 'N': '-.', 'O': '---', 'P': '.--.', 'Q': '--.-', 'R': '.-.', 'S': '...', 'T': '-',
  'U': '..-', 'V': '...-', 'W': '.--', 'X': '-..-', 'Y': '-.--', 'Z': '--..', '0': '-----', '1': '.----', '2': '..---',
  '3': '...--', '4': '....-', '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.', ' ': '/'
};

const MORSE_DECODE = Object.fromEntries(Object.entries(MORSE_CODE).map(([k, v]) => [v, k]));

export default function CipherTool() {
  const { shutdown } = useAppContext();
  const [inputText, setInputText] = useState("");
  const [outputText, setOutputText] = useState("");
  const [cipherType, setCipherType] = useState<CipherType>("caesar");
  const [shift, setShift] = useState(3);
  const [key, setKey] = useState("");
  const [mode, setMode] = useState<"encode" | "decode">("decode");

  const caesarCipher = (text: string, shift: number, decode: boolean): string => {
    const s = decode ? -shift : shift;
    return text.split('').map(char => {
      if (char.match(/[a-z]/i)) {
        const base = char === char.toUpperCase() ? 65 : 97;
        return String.fromCharCode(((char.charCodeAt(0) - base + s + 26) % 26) + base);
      }
      return char;
    }).join('');
  };

  const atbashCipher = (text: string): string => {
    return text.split('').map(char => {
      if (char.match(/[a-z]/i)) {
        const base = char === char.toUpperCase() ? 65 : 97;
        return String.fromCharCode(base + (25 - (char.charCodeAt(0) - base)));
      }
      return char;
    }).join('');
  };

  const vigenereCipher = (text: string, key: string, decode: boolean): string => {
    if (!key) return text;
    const keyUpper = key.toUpperCase().replace(/[^A-Z]/g, '');
    if (!keyUpper) return text;
    let keyIndex = 0;
    return text.split('').map(char => {
      if (char.match(/[a-z]/i)) {
        const base = char === char.toUpperCase() ? 65 : 97;
        const shift = keyUpper.charCodeAt(keyIndex % keyUpper.length) - 65;
        keyIndex++;
        const s = decode ? -shift : shift;
        return String.fromCharCode(((char.charCodeAt(0) - base + s + 26) % 26) + base);
      }
      return char;
    }).join('');
  };

  const morseEncode = (text: string): string => {
    return text.toUpperCase().split('').map(char => MORSE_CODE[char] || char).join(' ');
  };

  const morseDecode = (text: string): string => {
    return text.split(' ').map(code => MORSE_DECODE[code] || code).join('');
  };

  const binaryEncode = (text: string): string => {
    return text.split('').map(char => char.charCodeAt(0).toString(2).padStart(8, '0')).join(' ');
  };

  const binaryDecode = (text: string): string => {
    return text.split(' ').map(bin => String.fromCharCode(parseInt(bin, 2))).join('');
  };

  const hexEncode = (text: string): string => {
    return text.split('').map(char => char.charCodeAt(0).toString(16).padStart(2, '0')).join(' ');
  };

  const hexDecode = (text: string): string => {
    return text.split(' ').map(hex => String.fromCharCode(parseInt(hex, 16))).join('');
  };

  const processCipher = useCallback(() => {
    if (!inputText.trim()) {
      setOutputText("");
      return;
    }

    let result = "";
    const decode = mode === "decode";

    switch (cipherType) {
      case "caesar":
        result = caesarCipher(inputText, shift, decode);
        break;
      case "rot13":
        result = caesarCipher(inputText, 13, false);
        break;
      case "atbash":
        result = atbashCipher(inputText);
        break;
      case "vigenere":
        result = vigenereCipher(inputText, key, decode);
        break;
      case "morse":
        result = decode ? morseDecode(inputText) : morseEncode(inputText);
        break;
      case "binary":
        result = decode ? binaryDecode(inputText) : binaryEncode(inputText);
        break;
      case "hex":
        result = decode ? hexDecode(inputText) : hexEncode(inputText);
        break;
      case "base64":
        try {
          result = decode ? atob(inputText) : btoa(inputText);
        } catch {
          result = "[INVALID BASE64]";
        }
        break;
      case "reverse":
        result = inputText.split('').reverse().join('');
        break;
    }

    setOutputText(result);
  }, [inputText, cipherType, shift, key, mode]);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(outputText);
  };

  const swapTexts = () => {
    setInputText(outputText);
    setOutputText("");
  };

  return (
    <div className="min-h-screen bg-[#0b0b0b] text-[#d22] font-mono pb-mobile-nav">
      <div className="scanline z-50 pointer-events-none fixed inset-0" />

      <header className="sticky top-0 z-30 bg-[#0b0b0b]/95 backdrop-blur border-b border-[#3a0000] p-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Lock className="w-8 h-8" />
            <div>
              <GlitchText text="Cipher Decoder" className="text-xl font-bold uppercase tracking-widest" />
              <p className="text-xs text-[#d22]/60">CRYPTANALYSIS MODULE</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/">
              <Button variant="outline" size="sm" className="border-[#3a0000] text-[#d22]/70" data-testid="link-dashboard">
                <ArrowLeft className="w-4 h-4 mr-1" /> Dashboard
              </Button>
            </Link>
            <Button variant="outline" size="icon" onClick={shutdown} className="border-[#3a0000] text-[#d22]/70" data-testid="button-shutdown">
              <Power className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4 space-y-4">
        <TerminalCard title="Configuration">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] uppercase text-[#d22]/60">Cipher Type</label>
              <Select value={cipherType} onValueChange={(v) => setCipherType(v as CipherType)}>
                <SelectTrigger className="bg-black/50 border-[#3a0000] text-[#d22]" data-testid="select-cipher-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#0b0b0b] border-[#3a0000]">
                  <SelectItem value="caesar">Caesar Cipher</SelectItem>
                  <SelectItem value="rot13">ROT13</SelectItem>
                  <SelectItem value="atbash">Atbash</SelectItem>
                  <SelectItem value="vigenere">Vigenere</SelectItem>
                  <SelectItem value="morse">Morse Code</SelectItem>
                  <SelectItem value="binary">Binary</SelectItem>
                  <SelectItem value="hex">Hexadecimal</SelectItem>
                  <SelectItem value="base64">Base64</SelectItem>
                  <SelectItem value="reverse">Reverse</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] uppercase text-[#d22]/60">Mode</label>
              <Select value={mode} onValueChange={(v) => setMode(v as "encode" | "decode")}>
                <SelectTrigger className="bg-black/50 border-[#3a0000] text-[#d22]" data-testid="select-mode">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#0b0b0b] border-[#3a0000]">
                  <SelectItem value="decode">Decode</SelectItem>
                  <SelectItem value="encode">Encode</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {cipherType === "caesar" && (
              <div className="space-y-2">
                <label className="text-[10px] uppercase text-[#d22]/60">Shift (1-25)</label>
                <Input
                  type="number"
                  min={1}
                  max={25}
                  value={shift}
                  onChange={(e) => setShift(parseInt(e.target.value) || 3)}
                  className="bg-black/50 border-[#3a0000] text-[#d22]"
                  data-testid="input-shift"
                />
              </div>
            )}

            {cipherType === "vigenere" && (
              <div className="space-y-2">
                <label className="text-[10px] uppercase text-[#d22]/60">Key Word</label>
                <Input
                  type="text"
                  value={key}
                  onChange={(e) => setKey(e.target.value)}
                  placeholder="Enter key..."
                  className="bg-black/50 border-[#3a0000] text-[#d22]"
                  data-testid="input-key"
                />
              </div>
            )}
          </div>
        </TerminalCard>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TerminalCard title="Input">
            <Textarea
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Enter encrypted text to decode..."
              className="min-h-[200px] bg-black/50 border-[#3a0000] text-[#d22] font-mono resize-none"
              data-testid="textarea-input"
            />
          </TerminalCard>

          <TerminalCard title="Output" headerRight={
            <div className="flex gap-1">
              <Button variant="ghost" size="icon" onClick={swapTexts} className="h-6 w-6 text-[#d22]/70" data-testid="button-swap">
                <RotateCcw className="w-3 h-3" />
              </Button>
              <Button variant="ghost" size="icon" onClick={copyToClipboard} className="h-6 w-6 text-[#d22]/70" data-testid="button-copy">
                <Copy className="w-3 h-3" />
              </Button>
            </div>
          }>
            <div className="min-h-[200px] bg-black/50 border border-[#3a0000] p-3 font-mono text-sm text-[#d22] whitespace-pre-wrap break-all" data-testid="output-text">
              {outputText || <span className="text-[#d22]/40">Decoded output will appear here...</span>}
            </div>
          </TerminalCard>
        </div>

        <div className="flex justify-center">
          <Button onClick={processCipher} className="bg-[#d22]/20 border border-[#d22] text-[#d22] px-8" data-testid="button-process">
            <Unlock className="w-4 h-4 mr-2" />
            {mode === "decode" ? "DECODE" : "ENCODE"}
          </Button>
        </div>

        <TerminalCard title="Reference">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-[10px]">
            <div>
              <p className="text-[#d22]/60 mb-1">CAESAR</p>
              <p className="text-[#d22]/80">Shifts letters by N positions</p>
            </div>
            <div>
              <p className="text-[#d22]/60 mb-1">ROT13</p>
              <p className="text-[#d22]/80">Caesar with shift of 13</p>
            </div>
            <div>
              <p className="text-[#d22]/60 mb-1">ATBASH</p>
              <p className="text-[#d22]/80">A=Z, B=Y, C=X...</p>
            </div>
            <div>
              <p className="text-[#d22]/60 mb-1">VIGENERE</p>
              <p className="text-[#d22]/80">Keyword-based polyalphabetic</p>
            </div>
          </div>
        </TerminalCard>
      </main>
    </div>
  );
}
