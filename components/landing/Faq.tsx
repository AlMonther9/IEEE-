"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { faqData } from "@/data/faqData";

interface FAQItemProps {
  id: number;
  question: string;
  answer: string;
  isOpen: boolean;
  onToggle: () => void;
  reducedMotion: boolean;
}

function FAQItem({
  id,
  question,
  answer,
  isOpen,
  onToggle,
  reducedMotion,
}: FAQItemProps) {
  const buttonId = `faq-trigger-${id}`;
  const panelId = `faq-panel-${id}`;

  return (
    <div className="py-4">
      <h3 className="m-0">
        <button
          id={buttonId}
          type="button"
          aria-expanded={isOpen}
          aria-controls={panelId}
          onClick={onToggle}
          className="group flex w-full cursor-pointer items-start gap-4 rounded-sm text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-4 focus-visible:ring-offset-[#02040a]"
        >
          <span
            aria-hidden="true"
            className="relative mt-0.5 h-6 w-6 shrink-0 text-blue-500"
          >
            <Plus
              strokeWidth={1.75}
              className={`absolute inset-0 h-6 w-6 transition-all duration-200 motion-reduce:transition-none ${
                isOpen
                  ? "rotate-90 scale-0 opacity-0"
                  : "rotate-0 scale-100 opacity-100"
              }`}
            />
            <Minus
              strokeWidth={1.75}
              className={`absolute inset-0 h-6 w-6 transition-all duration-200 motion-reduce:transition-none ${
                isOpen
                  ? "rotate-0 scale-100 opacity-100"
                  : "-rotate-90 scale-0 opacity-0"
              }`}
            />
          </span>

          <span className="text-lg font-medium leading-7 text-neutral-200">
            {question}
          </span>
        </button>
      </h3>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            id={panelId}
            role="region"
            aria-labelledby={buttonId}
            initial={
              reducedMotion
                ? { opacity: 1, height: "auto" }
                : { opacity: 0, height: 0 }
            }
            animate={{ opacity: 1, height: "auto" }}
            exit={
              reducedMotion
                ? { opacity: 0, height: 0 }
                : { opacity: 0, height: 0 }
            }
            transition={{
              duration: reducedMotion ? 0 : 0.22,
              ease: [0.25, 0.1, 0.25, 1],
            }}
            className="overflow-hidden pl-10"
          >
            <p className="pt-1.5 text-base font-normal leading-6 text-neutral-400">
              {answer}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function FAQ() {
  const [openId, setOpenId] = useState<number | null>(null);
  const reducedMotion = Boolean(useReducedMotion());

  return (
    <section
      aria-labelledby="faq-heading"
      className="w-full bg-gradient-to-b from-[#02040a] via-[#030a1e] to-[#02040a] text-white"
    >
      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-8 px-4 py-20 md:grid-cols-2 md:gap-10 md:px-8 md:py-36">
        <h2
          id="faq-heading"
          className="text-center text-4xl font-bold leading-tight tracking-tight text-neutral-50 md:text-left md:text-6xl md:leading-[1.05]"
        >
          Frequently asked
          <span className="flex justify-center items-center text-4xl font-bold leading-tight tracking-tight text-neutral-50 md:text-left md:text-6xl md:leading-[1.05]">
            questions
          </span>
        </h2>

        <div className="divide-y divide-white/10">
          {faqData.map((item) => {
            const isOpen = openId === item.id;
            return (
              <FAQItem
                key={item.id}
                id={item.id}
                question={item.question}
                answer={item.answer}
                isOpen={isOpen}
                reducedMotion={reducedMotion}
                onToggle={() => setOpenId(isOpen ? null : item.id)}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
