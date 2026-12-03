"use client";

import Cal from "@calcom/embed-react";
import Image from "next/image";
import { useEffect } from "react";
import { getCalApi } from "@calcom/embed-react";
import { HomeNavbar } from "@/components/home/home-navbar";

function MeetingIcon({ kind }: { kind: "clock" | "meet" | "globe" }) {
  if (kind === "clock") {
    return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>;
  }
  if (kind === "meet") {
    return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7.5A2.5 2.5 0 0 1 6.5 5h7A2.5 2.5 0 0 1 16 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-7A2.5 2.5 0 0 1 4 16.5z" /><path d="m16 9 4-2v10l-4-2" /></svg>;
  }
  return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3.5 9h17M3.5 15h17M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></svg>;
}

export function BookingPage() {
  useEffect(() => {
    let active = true;
    void getCalApi().then((calApi) => {
      if (!active) return;
      calApi("ui", {
        theme: "light",
        hideEventTypeDetails: true,
        styles: {
          branding: { brandColor: "#DC532C" },
          body: { background: "transparent" },
        },
      });
    });
    return () => { active = false; };
  }, []);

  return (
    <>
      <HomeNavbar page="booking" />
      <main className="booking-page">
        <div className="booking-layout">
          <section className="booking-intro" aria-labelledby="booking-heading">
            <div className="booking-brand">
              <div className="booking-brand-mark">
                <Image src="/assets/navbar-mark.svg" alt="" width={40} height={40} priority />
              </div>
              <span>CoDesign Forge Agency</span>
            </div>

            <div className="booking-copy">
              <h1 id="booking-heading">Let&apos;s Talk About Your Next Big Idea.</h1>
              <p>
                Book a free 30-minute discovery call with our team to discuss your project goals, understand your business needs, explore creative opportunities, and discover how our design and development expertise can transform your ideas into meaningful digital experiences.
              </p>
            </div>

            <ul className="booking-details" aria-label="Meeting details">
              <li><MeetingIcon kind="clock" /><span>30-minute</span></li>
              <li><MeetingIcon kind="meet" /><span>Google Meet</span></li>
              <li><MeetingIcon kind="globe" /><span>Asia/Dhaka</span></li>
            </ul>
          </section>

          <section className="booking-calendar-card" aria-label="Choose a date and time">
            <div className="booking-calendar-inner">
              <Cal
                calLink="codesignforge/30min"
                config={{
                  layout: "month_view",
                  theme: "light",
                }}
                className="booking-cal-embed"
                aria-label="Cal.com booking calendar"
              />
            </div>
            <p className="booking-calendar-note">Choose a date and time to continue to the booking details.</p>
          </section>
        </div>
      </main>
    </>
  );
}
