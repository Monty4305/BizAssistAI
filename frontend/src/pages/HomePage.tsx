import React, { useState } from "react";
import {
  ArrowRight,
  Bot,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  Clock,
  Code2,
  GraduationCap,
  HelpCircle,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  Workflow,
  Zap,
} from "lucide-react";
import { useBusinessInfo } from "../context/BusinessContext";
import { LeadForm } from "../components/LeadForm";

export const HomePage: React.FC = () => {
  const { businessInfo, isLoading, error } = useBusinessInfo();
  const [openFaqId, setOpenFaqId] = useState<number | null>(null);
  const [selectedServiceForForm, setSelectedServiceForForm] = useState<string | null>(null);

  const settings = businessInfo?.settings;
  const knowledge = businessInfo?.knowledge || [];

  const companyEntries = knowledge.filter((k) => k.category === "company_info");
  const serviceEntries = knowledge.filter((k) => k.category === "services");
  const courseEntries = knowledge.filter((k) => k.category === "courses");
  const pricingEntries = knowledge.filter((k) => k.category === "pricing");
  const faqEntries = knowledge.filter((k) => k.category === "faqs" || k.category === "policies");

  const serviceOptions = [...serviceEntries, ...courseEntries].map((item) => item.title);

  const handleEnquireAbout = (title: string) => {
    setSelectedServiceForForm(title);
    const contactEl = document.getElementById("contact");
    contactEl?.scrollIntoView({ behavior: "smooth" });
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-24 text-center text-sm text-slate-600">
        Loading business configuration...
      </div>
    );
  }

  if (error && !businessInfo) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-slate-50 py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 text-xs font-semibold text-blue-700">
                <Sparkles className="h-3.5 w-3.5" />
                Intelligent Business Assistant &amp; Lead Automation Platform
              </div>
              <h1 className="mt-5 text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
                {settings?.business_name || "BizAssist AI"}
              </h1>
              <p className="mt-4 text-lg font-medium text-blue-800">
                {settings?.tagline}
              </p>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600">
                {settings?.business_description}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <a
                  href="#contact"
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
                >
                  Request a Callback
                  <ArrowRight className="h-4 w-4" />
                </a>
                <a
                  href="#courses"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
                >
                  Explore Courses &amp; Fees
                </a>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
                    <Bot className="h-5 w-5 text-blue-400" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      Live AI Business Concierge
                    </h2>
                    <p className="text-xs text-slate-500">
                      Grounded in database knowledge • English, हिंदी &amp; Hinglish
                    </p>
                  </div>
                </div>
                <ul className="mt-4 space-y-3 text-sm text-slate-700">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                    <span>Ask about services, training tracks, fees, and schedules</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                    <span>Submit enquiries with automatic 24-hour follow-up scheduling</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                    <span>Real-time updates whenever administrators edit knowledge entries</span>
                  </li>
                </ul>
                <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                  Tip: Click <span className="font-semibold text-slate-900">“Ask BizAssist AI”</span> in the bottom-right corner to test the live Gemini assistant.
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Business Introduction */}
      <section id="about" className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">
              About The Demonstration Business
            </span>
            <h2 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
              Practical Engineering &amp; Applied AI Programs
            </h2>
            <p className="mt-3 text-base text-slate-600">{settings?.business_description}</p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
            {companyEntries.map((entry) => (
              <div
                key={entry.id}
                className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <h3 className="text-base font-semibold text-slate-900">{entry.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{entry.content}</p>
              </div>
            ))}
            <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-6">
              <h3 className="text-base font-semibold text-slate-900">
                Configurable Multi-Business Ready
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">
                Every business detail, knowledge entry, and chatbot welcome message on this page is
                loaded dynamically from PostgreSQL/SQLite and can be updated anytime from the Admin
                Console without touching code.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section id="services" className="border-t border-slate-200 bg-slate-50 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                Software &amp; AI Services
              </span>
              <h2 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
                Enterprise Delivery &amp; Automation Solutions
              </h2>
            </div>
            <p className="max-w-md text-sm text-slate-600">
              Loaded directly from active <code className="text-xs">services</code> knowledge base records.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {serviceEntries.map((service) => (
              <div
                key={service.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                    <Briefcase className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-slate-900">{service.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{service.content}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleEnquireAbout(service.title)}
                  className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-800"
                >
                  Enquire about this service
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Training Courses & Pricing */}
      <section id="courses" className="border-t border-slate-200 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">
              Training Courses
            </span>
            <h2 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
              Career-Focused Engineering &amp; AI Tracks
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            {courseEntries.map((course) => (
              <div
                key={course.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div>
                  <div className="flex items-center gap-2 text-blue-600">
                    <GraduationCap className="h-5 w-5" />
                    <span className="text-xs font-semibold uppercase tracking-wide">
                      Training Track
                    </span>
                  </div>
                  <h3 className="mt-3 text-lg font-semibold text-slate-900">{course.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{course.content}</p>
                </div>
                <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
                  <span className="text-xs font-medium text-slate-500">Live &amp; Hybrid Batches</span>
                  <button
                    type="button"
                    onClick={() => handleEnquireAbout(course.title)}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-800"
                  >
                    Request Syllabus &amp; Fees
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {pricingEntries.length > 0 && (
            <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-6">
              {pricingEntries.map((pricing) => (
                <div key={pricing.id}>
                  <h3 className="text-base font-semibold text-slate-900">{pricing.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-700">{pricing.content}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Benefits Section */}
      <section id="benefits" className="border-t border-slate-200 bg-slate-900 py-16 text-white sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-400">
              Platform Capabilities
            </span>
            <h2 className="mt-2 text-2xl font-bold sm:text-3xl">
              Why Teams Use BizAssist AI
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Bot,
                title: "Grounded Gemini AI",
                desc: "Answers visitor queries accurately from your live SQL knowledge base without fabricating prices.",
              },
              {
                icon: Workflow,
                title: "Automated Follow-ups",
                desc: "Every validated lead atomically creates a 24-hour follow-up task and audit log.",
              },
              {
                icon: Code2,
                title: "Consent-First Capture",
                desc: "Explicit consent timestamps, duplicate protection, and zero automatic fake lead creation.",
              },
              {
                icon: Zap,
                title: "Admin Control Center",
                desc: "Track metrics, inspect chats, manage leads, export CSVs, and edit knowledge in real time.",
              },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="rounded-xl border border-slate-800 bg-slate-800/60 p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600/20 text-blue-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-white">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="border-t border-slate-200 py-16 sm:py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">
              Frequently Asked Questions
            </span>
            <h2 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
              Answers &amp; Policies
            </h2>
          </div>

          <div className="mt-10 space-y-3">
            {faqEntries.map((faq) => {
              const isExpanded = openFaqId === faq.id;
              return (
                <div
                  key={faq.id}
                  className="rounded-xl border border-slate-200 bg-white overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqId(isExpanded ? null : faq.id)}
                    className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold text-slate-900 hover:bg-slate-50"
                  >
                    <span className="flex items-center gap-2.5">
                      <HelpCircle className="h-4 w-4 shrink-0 text-blue-600" />
                      {faq.title}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-500 transition ${
                        isExpanded ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isExpanded && (
                    <div className="border-t border-slate-100 bg-slate-50 px-5 py-4 text-sm leading-relaxed text-slate-600">
                      {faq.content}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Contact & Enquiry Form Section */}
      <section id="contact" className="border-t border-slate-200 bg-slate-50 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-6">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                  Contact &amp; Enquiry
                </span>
                <h2 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
                  Request a Callback or Course Consultation
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  Submit your details with consent to register your enquiry. Our automation engine
                  immediately schedules a 24-hour follow-up task for our team.
                </p>
              </div>

              <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
                <div className="flex items-start gap-3 text-sm">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                  <div>
                    <div className="font-medium text-slate-900">Email</div>
                    <div className="text-slate-600">{settings?.business_email}</div>
                  </div>
                </div>
                <div className="flex items-start gap-3 text-sm">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                  <div>
                    <div className="font-medium text-slate-900">Phone</div>
                    <div className="text-slate-600">{settings?.business_phone}</div>
                  </div>
                </div>
                <div className="flex items-start gap-3 text-sm">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                  <div>
                    <div className="font-medium text-slate-900">Operating Hours</div>
                    <div className="text-slate-600">{settings?.operating_hours}</div>
                  </div>
                </div>
                <div className="flex items-start gap-3 text-sm">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                  <div>
                    <div className="font-medium text-slate-900">Address</div>
                    <div className="text-slate-600">{settings?.address}</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                <h3 className="mb-5 text-lg font-semibold text-slate-900">
                  Business &amp; Course Enquiry Form
                </h3>
                <LeadForm
                  source="website"
                  serviceOptions={serviceOptions}
                  defaultService={selectedServiceForForm}
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
