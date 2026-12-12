import React, { useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import { Camera, Download, Share2 } from 'lucide-react';
import { FounderPortraitSvg, JamJarMascot } from '../characters/FounderPortraits';
import { formatRarityLabel, getLevelConfig, type CardRarity } from '../characters/roster';

interface PowerCardProps {
  playerName: string;
  levelReached: number;
  score: number;
  outcome: 'won' | 'lost';
  rarity: Exclude<CardRarity, null>;
  onFeedback?: (msg: string) => void;
}

export const PowerCard: React.FC<PowerCardProps> = ({
  playerName,
  levelReached,
  score,
  outcome,
  rarity,
  onFeedback,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [photoSrc, setPhotoSrc] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const cfg = getLevelConfig(levelReached);
  const isGold = rarity === 'LEGENDARY_GOLD';

  const handlePhotoUpload = (ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      if (typeof e.target?.result === 'string') {
        setPhotoSrc(e.target.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const renderCardBlob = async (): Promise<Blob | null> => {
    if (!cardRef.current) return null;
    const canvas = await html2canvas(cardRef.current, {
      scale: 2,
      backgroundColor: isGold ? '#faf0ca' : '#ffffff',
      useCORS: true,
    });
    return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png'));
  };

  const triggerDownload = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `lets-jam-${cfg.founder.id}-${rarity.toLowerCase()}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleDownload = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const blob = await renderCardBlob();
      if (blob) {
        triggerDownload(blob);
        onFeedback?.('Power Card PNG downloaded.');
      }
    } catch {
      onFeedback?.('Could not export image. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleShare = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const blob = await renderCardBlob();
      if (!blob) return;

      const file = new File([blob], 'lets-jam-power-card.png', { type: 'image/png' });
      const nav = navigator as Navigator & {
        canShare?: (data: ShareData) => boolean;
      };

      if (nav.share && nav.canShare && nav.canShare({ files: [file] })) {
        await nav.share({
          title: `Let's Jam — ${cfg.founder.name}`,
          text: `I scored ${score.toLocaleString()} pts in Let's Jam! I got my jam. Can you beat me?`,
          files: [file],
        });
        onFeedback?.('Power Card shared!');
      } else if (nav.share) {
        await nav.share({
          title: `Let's Jam — ${cfg.founder.name}`,
          text: `I scored ${score.toLocaleString()} pts in Let's Jam! I got my jam. Can you beat me?`,
          url: window.location.href,
        });
        triggerDownload(blob);
        onFeedback?.('Shared link & downloaded Power Card PNG.');
      } else {
        triggerDownload(blob);
        onFeedback?.('Web Share unavailable here — Power Card PNG downloaded instead.');
      }
    } catch {
      onFeedback?.('Share canceled or unavailable.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto flex flex-col gap-4">
      {/* Capturable Card Surface (mirrors provided Stitch monochrome + gold design) */}
      <article
        ref={cardRef}
        className={`rounded-xl p-5 flex flex-col gap-4 border-2 ${
          isGold
            ? 'bg-[#faf0ca] text-[#1b1b1b] border-[#8a6508] shadow-[0_0_40px_rgba(184,134,11,0.28)]'
            : 'bg-white text-[#1b1b1b] border-white'
        }`}
      >
        {/* Jammie Top Strip */}
        <div
          className={`flex items-center justify-between pb-3 border-b ${
            isGold ? 'border-[#8a6508]' : 'border-neutral-300'
          }`}
        >
          <div className="flex items-center gap-2">
            <JamJarMascot size={26} />
            <span className="font-mono-num text-xs font-bold tracking-wider">
              JAMMIE.AI · POWER CARD
            </span>
          </div>
          <span
            className={`font-mono-num text-[11px] font-bold px-2.5 py-1 rounded ${
              isGold ? 'bg-[#8a6508] text-white' : 'bg-black text-white'
            }`}
          >
            {formatRarityLabel(rarity)}
          </span>
        </div>

        {/* Header Meta */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <p
              className={`font-mono-num text-[11px] font-semibold ${
                isGold ? 'text-[#8a6508]' : 'text-neutral-600'
              }`}
            >
              LEVEL 0{levelReached} · {outcome === 'won' ? 'CHAMPION' : 'REACHED'} · {playerName}
            </p>
            <h3 className="font-display text-4xl font-extrabold uppercase tracking-tight leading-none mt-0.5">
              {cfg.founder.name}
            </h3>
            <p className="text-xs text-neutral-700 mt-0.5">{cfg.founder.affiliation}</p>
          </div>

          <div className="text-right shrink-0">
            <span className="block font-mono-num text-[10px] text-neutral-600">SCORE</span>
            <span className="font-mono-num text-xl font-bold leading-none">
              {score.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Dual Portrait Row: Player Upload + Founder Portrait */}
        <div className="grid grid-cols-2 gap-3">
          <label
            htmlFor="power-card-photo-input"
            className={`cursor-pointer relative aspect-square rounded-lg border-2 border-dashed flex flex-col items-center justify-center gap-1.5 overflow-hidden text-center p-2 transition-colors ${
              isGold
                ? 'bg-[#fff9e6] border-[#8a6508] hover:bg-[#f5e7b2]'
                : 'bg-neutral-100 border-black hover:bg-neutral-200'
            }`}
          >
            <input
              id="power-card-photo-input"
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="hidden"
            />
            {photoSrc ? (
              <img
                src={photoSrc}
                alt={`${playerName} portrait`}
                className="absolute inset-0 w-full h-full object-cover grayscale contrast-125"
              />
            ) : (
              <>
                <Camera className="w-6 h-6 text-neutral-800" />
                <span className="font-mono-num text-[11px] font-bold text-neutral-800">
                  ADD YOUR PHOTO
                </span>
              </>
            )}
          </label>

          <div
            className={`relative aspect-square rounded-lg border-2 overflow-hidden bg-[#f5f5f5] ${
              isGold ? 'border-[#8a6508]' : 'border-black'
            }`}
          >
            <FounderPortraitSvg variant={cfg.founder.visualVariant} />
          </div>
        </div>

        {/* Funny Personalised Tagline */}
        <p
          className={`text-xs italic font-medium px-3 py-2 rounded-lg border ${
            isGold
              ? 'bg-[#fff9e6] border-[#8a6508]/40 text-[#1b1b1b]'
              : 'bg-neutral-100 border-neutral-300 text-neutral-800'
          }`}
        >
          &ldquo;{cfg.founder.tagline}&rdquo;
        </p>

        {/* Skills Strip */}
        <div className="flex flex-wrap gap-1.5">
          {cfg.founder.skills.map((skill) => (
            <span
              key={skill}
              className={`font-mono-num text-[11px] font-semibold px-2 py-1 rounded border ${
                isGold
                  ? 'bg-[#fff9e6] border-[#8a6508]/40 text-[#1b1b1b]'
                  : 'bg-neutral-100 border-neutral-300 text-[#1b1b1b]'
              }`}
            >
              {skill}
            </span>
          ))}
        </div>

        {/* Three Gameplay Attributes */}
        <div
          className={`grid grid-cols-3 gap-2 pt-3 border-t text-center ${
            isGold ? 'border-[#8a6508]/40' : 'border-neutral-300'
          }`}
        >
          <div>
            <span className="block font-mono-num text-[10px] text-neutral-600">INNOVATION</span>
            <span className="font-mono-num text-base font-bold">{cfg.founder.attributes.innovation}</span>
          </div>
          <div>
            <span className="block font-mono-num text-[10px] text-neutral-600">STRATEGY</span>
            <span className="font-mono-num text-base font-bold">{cfg.founder.attributes.strategy}</span>
          </div>
          <div>
            <span className="block font-mono-num text-[10px] text-neutral-600">LEADERSHIP</span>
            <span className="font-mono-num text-base font-bold">{cfg.founder.attributes.leadership}</span>
          </div>
        </div>

        {/* Signature Callout */}
        <div
          className={`text-center font-display text-lg font-extrabold tracking-wide pt-2 border-t ${
            isGold ? 'border-[#8a6508]/40 text-[#8a6508]' : 'border-neutral-300 text-black'
          }`}
        >
          I GOT MY JAM. CAN YOU BEAT ME?
        </div>
      </article>

      {/* Card Export & Share Buttons */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={handleDownload}
          disabled={busy}
          className="min-h-[48px] px-4 py-2.5 rounded-xl bg-white text-black font-semibold text-sm hover:bg-neutral-200 active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span className="truncate">Download Card</span>
        </button>

        <button
          type="button"
          onClick={handleShare}
          disabled={busy}
          className={`min-h-[48px] px-4 py-2.5 rounded-xl font-semibold text-sm active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 ${
            isGold
              ? 'bg-[#8a6508] text-white hover:bg-[#705106]'
              : 'bg-neutral-900 text-white border border-white/40 hover:bg-neutral-800'
          }`}
        >
          <Share2 className="w-4 h-4 shrink-0" />
          <span className="truncate">Share Power Card</span>
        </button>
      </div>
    </div>
  );
};
