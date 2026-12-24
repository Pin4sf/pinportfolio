"use client";

import {
  Fragment,
  useEffect,
  useRef,
  useMemo,
  useCallback,
  useState,
} from "react";
import dynamic from "next/dynamic";
import gsap from "gsap";
import styles from "./Hero.module.scss";
import { heroData } from "@/data/portfolio";
import { useReducedMotion } from "@/app/hooks/useReducedMotion";
import { useGpuTier } from "@/app/hooks/useGpuTier";
import { shouldEnableHeroEffects } from "@/lib/heroEffects";
import {
  Github,
  Linkedin,
  Twitter,
  Instagram,
  type LucideIcon,
} from "lucide-react";
import ErrorBoundary from "../ErrorBoundary";
import ExternalLink from "../ui/ExternalLink";

interface HeroNetworkInformation {
  readonly saveData?: boolean;
  addEventListener?: (type: "change", listener: () => void) => void;
  removeEventListener?: (type: "change", listener: () => void) => void;
}

declare global {
  interface Navigator {
    readonly connection?: HeroNetworkInformation;
  }
}

const AsciiField = dynamic(() => import("../three/AsciiField"), {
  ssr: false,
});

const iconMap: Record<string, LucideIcon> = {
  linkedin: Linkedin,
  github: Github,
  twitter: Twitter,
  instagram: Instagram,
};

function useReducedData() {
  const [reducedData, setReducedData] = useState(true);

  useEffect(() => {
    const connection = navigator.connection;
    const syncPreference = () => setReducedData(connection?.saveData === true);

    syncPreference();
    connection?.addEventListener?.("change", syncPreference);
    return () => connection?.removeEventListener?.("change", syncPreference);
  }, []);

  return reducedData;
}

function useHeroCapabilities() {
  const [capabilities, setCapabilities] = useState({
    viewportWidth: 0,
    interactionCapable: false,
  });

  useEffect(() => {
    if (typeof window.matchMedia !== "function") {
      setCapabilities({
        viewportWidth: window.innerWidth,
        interactionCapable: true,
      });
      return;
    }

    const desktopQuery = window.matchMedia("(min-width: 1024px)");
    const interactionQuery = window.matchMedia(
      "(hover: hover) and (pointer: fine)",
    );
    const syncCapabilities = () => {
      setCapabilities({
        viewportWidth: desktopQuery.matches ? window.innerWidth : 0,
        interactionCapable: interactionQuery.matches,
      });
    };

    syncCapabilities();
    desktopQuery.addEventListener("change", syncCapabilities);
    interactionQuery.addEventListener("change", syncCapabilities);
    window.addEventListener("resize", syncCapabilities);
    return () => {
      desktopQuery.removeEventListener("change", syncCapabilities);
      interactionQuery.removeEventListener("change", syncCapabilities);
      window.removeEventListener("resize", syncCapabilities);
    };
  }, []);

  return capabilities;
}

export default function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const nameRef = useRef<HTMLHeadingElement>(null);
  const taglineRef = useRef<HTMLParagraphElement>(null);
  const subtitleRef = useRef<HTMLParagraphElement>(null);
  const socialsRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const charsRef = useRef<HTMLSpanElement[]>([]);
  const reducedMotion = useReducedMotion();
  const reducedData = useReducedData();
  const [fieldFailed, setFieldFailed] = useState(false);
  const { viewportWidth, interactionCapable } = useHeroCapabilities();
  const gpuTier = useGpuTier();

  const enableHeroEffects = shouldEnableHeroEffects({
    reducedMotion,
    reducedData,
    viewportWidth,
    interactionCapable,
    gpuTier,
  });
  const handleFieldFailure = useCallback(() => setFieldFailed(true), []);

  // Letters move one by one, but each word stays on one line.
  const nameWords = useMemo(() => {
    let index = 0;
    return heroData.name
      .split(" ")
      .map((word) => Array.from(word, (char) => ({ char, index: index++ })));
  }, []);

  const setCharRef = useCallback((el: HTMLSpanElement | null, idx: number) => {
    if (el) charsRef.current[idx] = el;
  }, []);

  // Entrance animation — stagger characters from bottom
  useEffect(() => {
    if (reducedMotion) return;

    const chars = charsRef.current.filter(Boolean);
    if (chars.length === 0) return;

    gsap.set(chars, { y: "110%", opacity: 0 });
    gsap.set(taglineRef.current, { y: 20, opacity: 0 });
    gsap.set(subtitleRef.current, { y: 12, opacity: 0 });

    // Follow the clock, not the frame count, so a slow device isn't left with
    // a half-drawn name.
    gsap.ticker.lagSmoothing(0);
    const tl = gsap.timeline({ delay: 0.2 });

    tl.to(
      chars,
      {
        y: "0%",
        opacity: 1,
        duration: 0.8,
        stagger: 0.025,
        ease: "power4.out",
      },
      "-=0.2",
    )
      .to(
        taglineRef.current,
        { y: 0, opacity: 1, duration: 0.6, ease: "power3.out" },
        "-=0.3",
      )
      .to(
        subtitleRef.current,
        { y: 0, opacity: 1, duration: 0.45, ease: "power3.out" },
        "-=0.35",
      )
      .fromTo(
        socialsRef.current?.children
          ? Array.from(socialsRef.current.children)
          : [],
        { y: 10, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.4,
          stagger: 0.04,
          ease: "power3.out",
        },
        "-=0.2",
      );
  }, [reducedMotion]);

  // Magnetic text — characters repel from cursor on resolved capable desktops.
  useEffect(() => {
    if (!enableHeroEffects) return;

    const section = sectionRef.current;
    const chars = charsRef.current.filter(Boolean);
    if (!section || chars.length === 0) return;

    if (window.matchMedia("(pointer: coarse)").matches) return;

    const RADIUS = 150;
    const STRENGTH = 25;

    const quickX = chars.map((el) =>
      gsap.quickTo(el, "x", { duration: 0.4, ease: "power3" }),
    );
    const quickY = chars.map((el) =>
      gsap.quickTo(el, "y", { duration: 0.4, ease: "power3" }),
    );

    const handleMouseMove = (e: MouseEvent) => {
      chars.forEach((el, i) => {
        const rect = el.getBoundingClientRect();
        const charCenterX = rect.left + rect.width / 2;
        const charCenterY = rect.top + rect.height / 2;

        const dx = e.clientX - charCenterX;
        const dy = e.clientY - charCenterY;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < RADIUS) {
          const force = (1 - dist / RADIUS) * STRENGTH;
          const angle = Math.atan2(dy, dx);
          quickX[i](-Math.cos(angle) * force);
          quickY[i](-Math.sin(angle) * force);
        } else {
          quickX[i](0);
          quickY[i](0);
        }
      });
    };

    const handleMouseLeave = () => {
      chars.forEach((_, i) => {
        quickX[i](0);
        quickY[i](0);
      });
    };

    section.addEventListener("mousemove", handleMouseMove);
    section.addEventListener("mouseleave", handleMouseLeave);

    return () => {
      section.removeEventListener("mousemove", handleMouseMove);
      section.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, [enableHeroEffects]);

  // Cursor-responsive glow follows the same resolved capability gate.
  useEffect(() => {
    if (!enableHeroEffects) return;

    const section = sectionRef.current;
    const glow = glowRef.current;
    if (!section || !glow) return;

    const moveGlow = gsap.quickTo(glow, "left", {
      duration: 0.8,
      ease: "power3",
    });
    const moveGlowY = gsap.quickTo(glow, "top", {
      duration: 0.8,
      ease: "power3",
    });

    const handleMouseMove = (e: MouseEvent) => {
      const rect = section.getBoundingClientRect();
      moveGlow(e.clientX - rect.left);
      moveGlowY(e.clientY - rect.top);
    };

    section.addEventListener("mousemove", handleMouseMove);
    return () => section.removeEventListener("mousemove", handleMouseMove);
  }, [enableHeroEffects]);

  return (
    <section ref={sectionRef} id="home" className={styles.hero}>
      {/* Three.js backgrounds — disabled on mobile for GPU savings */}
      {!fieldFailed && (
        <ErrorBoundary>
          <AsciiField
            className={styles.field}
            still={reducedMotion || reducedData}
            onFailure={handleFieldFailure}
          />
        </ErrorBoundary>
      )}

      {/* Cursor-responsive glow (hidden on low tier) */}
      {enableHeroEffects && (
        <div ref={glowRef} className={styles.glow} aria-hidden="true" />
      )}

      <div className={styles.content} data-calm-zone>
        <p className={styles.eyebrow}>{heroData.eyebrow}</p>
        <h1 ref={nameRef} className={styles.name}>
          {nameWords.map((word, position) => (
            <Fragment key={position}>
              {position > 0 && " "}
              <span className={styles.word}>
                {word.map(({ char, index }) => (
                  <span key={index} className={styles.charWrap}>
                    <span
                      ref={(el) => setCharRef(el, index)}
                      className={styles.char}
                    >
                      {char}
                    </span>
                  </span>
                ))}
              </span>
            </Fragment>
          ))}
        </h1>
        <p ref={taglineRef} className={styles.tagline}>
          {heroData.tagline}
        </p>
        <p ref={subtitleRef} className={styles.subtitle}>
          {heroData.subtitle}
        </p>
      </div>

      <div ref={socialsRef} className={styles.socials}>
        {heroData.socials.map((social) => {
          const Icon = iconMap[social.icon];
          return (
            <ExternalLink
              key={social.name}
              href={social.url}
              rel="noopener noreferrer"
              className={styles.socialLink}
              aria-label={social.name}
            >
              {Icon && <Icon size={18} />}
            </ExternalLink>
          );
        })}
      </div>

      <div className={styles.scrollIndicator}>
        <span className={styles.scrollLine} />
        <span className={styles.scrollText}>Scroll</span>
      </div>
    </section>
  );
}
