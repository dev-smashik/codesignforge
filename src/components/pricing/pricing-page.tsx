"use client";

import Image from "next/image";
import { Fragment, useState } from "react";
import { ContactForm } from "@/components/home/home-page";
import { HomeNavbar } from "@/components/home/home-navbar";
import { SiteContentProvider, useSiteContent } from "@/components/home/site-content-provider";
import { ServiceFooter } from "@/components/services/service-page";
import ShinyButton from "@/components/ui/shiny-button";
import { HeroGradientBars } from "@/components/ui/hero-gradient-bars";
import type { SiteContent } from "@/lib/site-content";

type Plan = {
  name: string;
  price: number;
  description: string;
  benefits: string[];
  action: string;
  popular?: boolean;
};

const plans: Plan[] = [
  {
    name: "Starter",
    price: 2900,
    description: "Reliable design and development support helping startups innovate, scale, and grow with confidence.",
    benefits: ["UX research", "UI design for web & mobile", "Responsive Design Optimization", "Up to 2 revisions per request", "Design system basics", "Shared Slack channel", "Weekly async updates"],
    action: "Start with Starter",
  },
  {
    name: "Professional",
    price: 5900,
    description: "Helping growing businesses strengthen their digital presence through consistent design and development improvements.",
    benefits: ["Everything in Starter", "Figma Prototype", "Design Documentation", "Front-end development (React)", "Unlimited revisions", "Full design system", "Bi-weekly strategy call"],
    action: "Choose Professional",
    popular: true,
  },
  {
    name: "Business",
    price: 9900,
    description: "Strategic design and development partnerships for established teams pursuing long-term growth.",
    benefits: ["Everything in Professional", "Full-stack development", "Analytics Setup", "User testing", "Branding & identity work", "Hosting & Domain Setup", "Weekly strategy call"],
    action: "Start with Business",
  },
];

const comparison = [
  { group: "Design", rows: [
    { feature: "UI design", values: ["check", "check", "check"] },
    { feature: "Design system", values: ["Basic", "Full", "Full"] },
    { feature: "UX research", values: ["check", "check", "check"] },
    { feature: "Branding & identity", values: ["—", "—", "check"] },
    { feature: "Figma Prototype", values: ["—", "check", "check"] },
  ] },
  { group: "Development", rows: [
    { feature: "Front-end development", values: ["check", "check", "check"] },
    { feature: "Back-end & integrations", values: ["—", "check", "check"] },
    { feature: "QA & performance audits", values: ["Bi-weekly", "Monthly", "Bi-weekly"] },
    { feature: "Hosting & Domain Setup", values: ["—", "—", "check"] },
  ] },
  { group: "Collaboration", rows: [
    { feature: "Team members", values: ["1", "2", "3"] },
    { feature: "First response", values: ["48h", "24h", "24h"] },
    { feature: "Strategy call", values: ["Bi-weekly", "Weekly", "Weekly"] },
  ] },
];

const paymentSteps = [
  {
    step: "Step 1", title: "50% Upfront Deposit", color: "blue",
    description: "Secure your project start date with a 50% upfront payment. We'll send you a USD invoice, and you can choose the payment method that works best for you. Once the deposit is confirmed, we'll begin your project within two business days.",
    label: "Tasks Involved", tasks: ["Invoice in USD", "Pay via Stripe", "Pay via Wise", "Visa & Cards Accepted", "NDA on Request"],
  },
  {
    step: "Step 2", title: "We Design", color: "green",
    description: "Our team brings your vision to life through thoughtful design and creative execution. Explore initial concepts within 48 hours, review weekly progress, and share your feedback as we refine every detail to match your expectations.",
    label: "Work Involved", tasks: ["First Designs in 48 Hours", "Weekly Progress Updates", "Unlimited Revisions", "Dedicated Project Manager"],
  },
  {
    step: "Step 3", title: "Final 50% on Delivery", color: "orange",
    description: "Once you're completely satisfied with the final designs, you'll pay the remaining 50% of the project fee. After payment, we'll hand over all design files, assets, and source materials, giving you full ownership of the completed work. Your maintenance and support period will also begin.",
    label: "Tasks Involved", tasks: ["Figma Source Files", "Full Ownership Transfer", "Developer Handoff", "Maintenance Begins"],
  },
  {
    step: "Step 4", title: "100% Satisfaction Guarantee", color: "violet",
    description: "Your satisfaction is our priority. If the delivered work doesn't meet the agreed expectations, we'll provide a full refund according to our refund policy. No hidden charges or unexpected costs, and any additional scope or changes will always be discussed and approved before proceeding.",
    label: "Included", tasks: ["100% Money Back", "No Hidden Fees", "Scope Changes Quoted First", "Pause or Cancel Subscriptions Anytime"],
  },
];

const faqs = [
  { question: "How much does a project cost?", answer: "We offer two ways to work together. Our monthly subscription plans start at $2,900/month for ongoing design and development support. For a fixed-scope project, most engagements start between $15k and $40k depending on the services, and you get a fixed quote at the end of week two, before any design or build work starts. Smaller tasks can start from $2K — tell us your budget in the contact form and we will recommend the right fit." },
  { question: "How long does a project take?", answer: "Most engagements take around twelve weeks from kickoff to launch. The exact schedule depends on the scope, feedback cycles, and the features your product needs." },
  { question: "Do you work with startups?", answer: "Yes. We partner with ambitious startups, SaaS teams, and established businesses, shaping the team and project scope around your stage and goals." },
  { question: "Where are you based?", answer: "We are based in Dhaka, Bangladesh and work with teams and businesses around the world." },
  { question: "What happens after launch?", answer: "We can stay on to monitor how the product is working, make improvements, and support your team as the business grows." },
];

function PricingHero() {
  return <section className="pricing-hero" aria-labelledby="pricing-heading">
    <div className="pricing-hero-glow" aria-hidden="true" />
    <div className="pricing-reeded-glass" aria-hidden="true">{Array.from({ length: 35 }, (_, i) => <span key={i} />)}</div>
    <HeroGradientBars className="pricing-hero-bars" />
    <div className="pricing-hero-inner">
      <div className="pricing-eyebrow"><span />Pricing</div>
      <div className="pricing-hero-copy">
        <h1 id="pricing-heading">Flexible pricing for every stage of growth.</h1>
        <div><p>Pay monthly or save 10% with yearly billing. Every plan is fixed-fee, with no hidden costs and no long-term lock-in.</p><p>Choose a plan that fits your team today, then scale your support as your product grows.</p></div>
      </div>
      <div className="pricing-statistics" aria-label="Company statistics">
        <div><strong>Since 2026</strong><span>Founded</span></div><i />
        <div><strong>10+</strong><span>Product Launched</span></div><i />
        <div><strong>4.8/5</strong><span>Average Client Rating</span></div><i />
        <div><strong>6+</strong><span>Countries our clients ship from</span></div>
      </div>
    </div>
  </section>;
}

function PlanCard({ plan, yearly }: { plan: Plan; yearly: boolean }) {
  const displayPrice = yearly ? Math.round(plan.price * 0.9) : plan.price;
  return <article className={`pricing-plan${plan.popular ? " pricing-plan-featured" : ""}`}>
    <div className="pricing-plan-content">
      <header className="pricing-plan-heading">
        <div className="pricing-plan-title"><h3>{plan.name}</h3>{plan.popular && <span className="pricing-popular">Popular</span>}</div>
        <p>{plan.description}</p>
        <div className="pricing-price"><strong>${displayPrice.toLocaleString("en-US")}</strong><span>/ month</span></div>
        <p className="pricing-billing-note">{yearly ? "Billed yearly · cancel anytime" : "Billed monthly · cancel anytime"}</p>
      </header>
      <ul className="pricing-benefits">
        {plan.benefits.map((benefit) => <li key={benefit}><svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M3.33398 11.2499L7.08398 15L16.2507 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>{benefit}</li>)}
      </ul>
    </div>
    {plan.popular ? (
      <ShinyButton
        href="#contact"
        label={plan.action}
        icon={<Image src="/assets/pricing/pricing-asset-7.svg" alt="" width={24} height={24} />}
        cornerRadius={8}
        fillColor="#000000"
        labelColor="#ffffff"
        accentColor="#dc532c"
        accentSoftColor="#fdba74"
        arcWidth={6}
        sweepDuration={3.2}
        style={{ width: "100%", height: 48, padding: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, lineHeight: "28px", fontFamily: "var(--font-bricolage), sans-serif", textDecoration: "none" }}
      />
    ) : (
      <a className="pricing-plan-action" href="#contact"><span>{plan.action}</span><Image src="/assets/pricing/pricing-asset-2.svg" alt="" width={24} height={24} /></a>
    )}
  </article>;
}

function PricingPlans() {
  const [yearly, setYearly] = useState(false);
  return <section className="pricing-plans" aria-label="Pricing plans">
    <div className="pricing-container">
      <div className="pricing-controls">
        <div className="pricing-actions">
          <a className="pricing-book-action" href="/booking">Book a free strategy call</a>
          <a className="pricing-one-time-action" href="#contact">One-Time Project</a>
        </div>
        <div className="pricing-billing-switch">
          <span className={!yearly ? "is-selected" : ""}>Monthly</span>
          <button type="button" role="switch" aria-checked={yearly} aria-label="Toggle yearly billing" onClick={() => setYearly((value) => !value)}>
            <span className="pricing-switch-art"><Image src="/assets/pricing/pricing-asset-3.svg" alt="" width={56} height={34} /></span>
            <span className="pricing-switch-knob" />
          </button>
          <span className={yearly ? "is-selected" : ""}>Yearly</span>
          <span className="pricing-discount"><Image src="/assets/pricing/pricing-asset-4.svg" alt="" width={13} height={19} />10% Off</span>
        </div>
      </div>
      <div className="pricing-plan-grid">{plans.map((plan) => <PlanCard key={plan.name} plan={plan} yearly={yearly} />)}</div>
    </div>
  </section>;
}

function ComparisonTable() {
  return <section className="pricing-comparison" aria-labelledby="pricing-comparison-heading">
    <div className="pricing-container">
      <h2 id="pricing-comparison-heading">Every detail, side by side.</h2>
      <div className="pricing-table-scroll" role="region" aria-label="Compare plan features" tabIndex={0}>
        <table className="pricing-table">
          <thead><tr><th scope="col">Features</th><th scope="col">Starter</th><th className="is-professional" scope="col">Professional</th><th scope="col">Business</th></tr></thead>
          <tbody>{comparison.map((section) => <Fragment key={section.group}>
            <tr className="pricing-table-group" key={`${section.group}-group`}><th colSpan={4} scope="colgroup">{section.group}</th></tr>
            {section.rows.map((row) => <tr key={`${section.group}-${row.feature}`}>
              <th scope="row">{row.feature}</th>
              {row.values.map((value, index) => <td className={index === 1 ? "is-professional" : undefined} key={`${row.feature}-${index}`}>
                {value === "check" ? <Image src="/assets/pricing/comparison-check.svg" alt="Included" width={16} height={16} /> : value}
              </td>)}
            </tr>)}
          </Fragment>)}</tbody>
        </table>
      </div>
    </div>
  </section>;
}

function PaymentProcess() {
  return <section className="pricing-payment" aria-labelledby="pricing-payment-heading">
    <div className="pricing-container">
      <div className="pricing-payment-heading">
        <div><span className="pricing-eyebrow"><span />Transparent Billing</span><h2 id="pricing-payment-heading">A Clear and Flexible Payment Process</h2></div>
        <p>Enjoy straightforward pricing, flexible billing options, and complete transparency throughout every stage of our partnership.</p>
      </div>
      <div className="pricing-payment-list">
        {paymentSteps.map((item) => <article className={`pricing-payment-card pricing-payment-${item.color}`} key={item.title}>
          <div className="pricing-payment-copy">
            <div className="pricing-step-label">{item.step}</div>
            <h3>{item.title}</h3>
            <p className="pricing-payment-description">{item.description}</p>
            <div className="pricing-payment-tasks"><h4>{item.label}</h4><ul>{item.tasks.map((task) => <li key={task}>{task}</li>)}</ul></div>
          </div>
          <Image className="pricing-payment-illustration" src="/assets/pricing/payment-illustration.png" alt="" width={316} height={316} />
        </article>)}
      </div>
    </div>
  </section>;
}

function PricingFaq() {
  const [active, setActive] = useState(0);
  return <section className="pricing-faq" aria-labelledby="pricing-faq-heading">
    <div className="pricing-faq-inner">
      <h2 id="pricing-faq-heading">Common questions</h2>
      <div className="pricing-faq-list">
        {faqs.map((faq, index) => {
          const open = active === index;
          return <article key={faq.question} className={open ? "is-open" : ""}>
            <button type="button" aria-expanded={open} onClick={() => setActive(open ? -1 : index)}><span>{faq.question}</span><span aria-hidden="true">{open ? "−" : "+"}</span></button>
            {open && <p>{faq.answer}</p>}
          </article>;
        })}
      </div>
    </div>
  </section>;
}

function PricingPageContent() {
  const content = useSiteContent();
  return <div className="pricing-page">
    <HomeNavbar page="pricing" />
    <main>
      <PricingHero />
      <PricingPlans />
      <ComparisonTable />
      <PaymentProcess />
      <PricingFaq />
      <section className="contact-section pricing-contact" id="contact" aria-label="Talk about your project">
        <div className="contact-grid">
          <div className="contact-copy"><div className="contact-intro"><h2>{content.contact.heading}</h2><p>{content.contact.description}</p></div>
            <div className="contact-details"><a href={`mailto:${content.contact.email}`}><span className="contact-detail-content"><span className="contact-email-icon"><Image src="/assets/contact/f0a1f.svg" alt="" width={10} height={10} /></span><span className="contact-detail-value">{content.contact.email}</span></span></a><a href={`tel:${content.contact.phone.replaceAll(" ", "")}`}><span className="contact-detail-content"><Image src="/assets/contact/555d1.png" alt="" width={16} height={16} /><span className="contact-detail-value">{content.contact.phone}</span></span></a></div>
          </div>
          <ContactForm contentOverride={content.contact} />
        </div>
      </section>
    </main>
    <ServiceFooter />
  </div>;
}

export function PricingPage({ content }: { content: SiteContent }) {
  return <SiteContentProvider content={content}><PricingPageContent /></SiteContentProvider>;
}
