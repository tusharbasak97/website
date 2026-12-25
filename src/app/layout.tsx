import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { LenisProvider } from "@/components/providers/lenis-provider";
import { Preloader } from "@/components/preloader";
import { config } from "@fortawesome/fontawesome-svg-core";
import "@fortawesome/fontawesome-svg-core/styles.css";

// Prevent FontAwesome from dynamically adding inline CSS since we import it above
config.autoAddCss = false;

const jakarta = localFont({
  src: [
    {
      path: "../../public/fonts/plus-jakarta-sans.woff2",
      style: "normal",
    },
    {
      path: "../../public/fonts/plus-jakarta-sans-ext.woff2",
      style: "normal",
    },
  ],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const jetbrainsMono = localFont({
  src: [
    {
      path: "../../public/fonts/jetbrains-mono.woff2",
      style: "normal",
    },
    {
      path: "../../public/fonts/jetbrains-mono-ext.woff2",
      style: "normal",
    },
  ],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const kaushanScript = localFont({
  src: [
    {
      path: "../../public/fonts/kaushan-script.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../public/fonts/kaushan-script-ext.woff2",
      weight: "400",
      style: "normal",
    },
  ],
  variable: "--font-kaushan-script",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "oklch(1 0 0)" },
    { media: "(prefers-color-scheme: dark)", color: "oklch(0.12 0.015 260)" },
  ],
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL("https://tusharbasak.vercel.app/"),
  title: {
    default: "Tushar Basak - Cybersecurity Analyst & Web Developer",
    template: "%s | Tushar Basak",
  },
  description:
    "Portfolio of Tushar Basak, an accomplished Cybersecurity Analyst and Web Developer. Specialized in penetration testing, ethical hacking, and building secure tools like the Strongest Password Generator (PassG) and TodoPomo.",
  keywords: [
    "Cybersecurity Analyst",
    "Web Developer",
    "Password Generator",
    "PassG",
    "Secure Password Tool",
    "SOC Analyst",
    "Penetration Tester",
    "Ethical Hacker",
    "Frontend Developer",
    "Tushar Basak",
    "TodoPomo",
    "React",
    "JavaScript",
  ],
  authors: [{ name: "Tushar Basak", url: "https://tusharbasak.vercel.app/" }],
  creator: "Tushar Basak",
  publisher: "Tushar Basak",
  category: "technology",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "profile",
    firstName: "Tushar",
    lastName: "Basak",
    username: "tusharbasak97",
    locale: "en_US",
    url: "https://tusharbasak.vercel.app/",
    siteName: "Tushar Basak Cybersecurity Portfolio",
    title: "Tushar Basak - Cybersecurity Analyst, SOC Analyst & Web Developer",
    description:
      "Cybersecurity Analyst & SOC Analyst trained at Tata Strive | SAP India, specializing in penetration testing, ethical hacking, threat hunting, vulnerability management, SIEM, incident response, cloud security (AWS, Azure, GCP), and security compliance. Targeting CompTIA Security+, CISSP, GSEC, eJPT, and OSCP.",
    images: [
      {
        url: "https://tusharbasak.vercel.app/assets/images/hero.webp",
        width: 1024,
        height: 1229,
        alt: "Tushar Basak - Cybersecurity Analyst Profile Picture",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Tushar Basak - Cybersecurity Analyst | SOC Analyst | Penetration Tester",
    description:
      "Cybersecurity Analyst & SOC Analyst specializing in penetration testing, ethical hacking, threat hunting, vulnerability management, SIEM, incident response, cloud security (AWS, Azure, GCP), and security compliance.",
    creator: "@tusharbasak97",
    images: [
      {
        url: "https://tusharbasak.vercel.app/assets/images/hero.webp",
        alt: "Tushar Basak - Cybersecurity Analyst Profile Picture",
      },
    ],
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/assets/images/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/assets/images/favicon-16x16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: [
      { url: "/assets/images/apple-touch-icon-180x180.png", sizes: "180x180", type: "image/png" },
    ],
  },
  manifest: "/site.webmanifest",
  verification: {
    google: "96vruK8SQFp_p8aIZS2Cd0PoBn6Tsb-FA3s1y_-TiNs",
  },
  alternates: {
    canonical: "https://tusharbasak.vercel.app/",
    languages: {
      "en-US": "https://tusharbasak.vercel.app/",
    },
  },
};

const jsonLdData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": "https://tusharbasak.vercel.app/#person",
      name: "Tushar Basak",
      alternateName: ["CyberBasak", "tusharbasak97"],
      jobTitle: "Cybersecurity Analyst & Full-Stack Web Developer",
      description:
        "Cybersecurity Analyst and SOC Analyst specializing in penetration testing, ethical hacking, threat hunting, vulnerability management, SIEM operations, incident response, cloud security (AWS, Azure, GCP), network security, application security, and security compliance.",
      url: "https://tusharbasak.vercel.app/",
      image: "https://tusharbasak.vercel.app/assets/images/hero.webp",
      birthDate: "1997-10-02",
      nationality: "Indian",
      address: {
        "@type": "PostalAddress",
        addressCountry: "IN",
        addressRegion: "India",
      },
      email: "tusharbasak97@gmail.com",
      telephone: "+91-8299312126",
      alumniOf: [
        {
          "@type": "CollegeOrUniversity",
          name: "Manipal University Jaipur",
        },
        {
          "@type": "CollegeOrUniversity",
          name: "Swami Vivekananda Subharti University",
        },
      ],
      knowsAbout: [
        "Cybersecurity Analyst",
        "Penetration Testing",
        "Ethical Hacking",
        "Threat Hunting",
        "Vulnerability Management",
        "SIEM Operations",
        "Incident Response",
        "Network Security",
        "Cloud Security",
        "Web Application Security",
        "Python",
        "Bash",
        "React",
        "Next.js",
        "TypeScript",
        "JavaScript",
        "Wireshark",
        "Nmap",
        "Burp Suite",
        "Nessus",
        "Metasploit",
        "Splunk",
        "Wazuh",
        "Linux",
        "Endpoint Hardening",
      ],
      hasCredential: [
        {
          "@type": "EducationalOccupationalCredential",
          name: "Master of Computer Applications (MCA)",
          recognizedBy: {
            "@type": "Organization",
            name: "Manipal University Jaipur",
          },
          dateCreated: "2023",
        },
        {
          "@type": "EducationalOccupationalCredential",
          name: "Bachelor of Science",
          recognizedBy: {
            "@type": "Organization",
            name: "Swami Vivekananda Subharti University",
          },
          dateCreated: "2019",
        },
        {
          "@type": "EducationalOccupationalCredential",
          name: "Cybersecurity Trainee",
          recognizedBy: {
            "@type": "Organization",
            name: "Tata Strive | SAP India",
          },
          dateCreated: "2024-09-07",
          url: "https://tusharbasak.vercel.app/assets/Strive.pdf",
        },
      ],
      hasOccupation: [
        {
          "@type": "Role",
          roleName: "IT Support Engineer",
          startDate: "2024-10",
          endDate: "2026-08",
          hasOccupation: {
            "@type": "Occupation",
            name: "IT Support Engineer",
          },
          description:
            "Managed core networking, VLANs, VPNs, firewall configuration, and endpoint security at Secure Life HR Service Private Ltd.",
        },
      ],
      sameAs: [
        "https://www.linkedin.com/in/tusharbasak97/",
        "https://github.com/tusharbasak97/",
        "https://tryhackme.com/p/tusharbasak97",
        "https://medium.com/@tusharbasak97/",
        "https://tusharbasak97.github.io/link-in-bio-website-dark/",
      ],
    },
    {
      "@type": "ProfilePage",
      "@id": "https://tusharbasak.vercel.app/#profilepage",
      url: "https://tusharbasak.vercel.app/",
      name: "Tushar Basak - Cybersecurity Analyst & Web Developer",
      mainEntity: { "@id": "https://tusharbasak.vercel.app/#person" },
      dateModified: "2026-12-25",
      inLanguage: "en-US",
    },
    {
      "@type": "WebSite",
      "@id": "https://tusharbasak.vercel.app/#website",
      name: "Tushar Basak Portfolio",
      alternateName: "Tushar Basak Cybersecurity Portfolio",
      url: "https://tusharbasak.vercel.app/",
      description:
        "Portfolio of Tushar Basak, Cybersecurity Analyst and Web Developer specializing in ethical hacking, penetration testing, and secure Next.js, React, and TypeScript web applications.",
      publisher: { "@id": "https://tusharbasak.vercel.app/#person" },
      inLanguage: "en-US",
    },
    {
      "@type": "Service",
      "@id": "https://tusharbasak.vercel.app/#service",
      name: "Tushar Basak Cybersecurity Services",
      description:
        "Cybersecurity consulting services including penetration testing, vulnerability assessment, and security auditing.",
      provider: { "@id": "https://tusharbasak.vercel.app/#person" },
      areaServed: "IN",
      url: "https://tusharbasak.vercel.app/#contact",
      serviceType: [
        "Cybersecurity Consulting",
        "Penetration Testing",
        "Vulnerability Assessment",
        "Security Auditing",
        "Web Application Security",
        "Network Hardening",
      ],
    },
    {
      "@type": "ItemList",
      "@id": "https://tusharbasak.vercel.app/#projects-list",
      name: "Featured Cybersecurity & Web Projects",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "PassG — Password Generator", url: "https://pass-g-kohl.vercel.app" },
        { "@type": "ListItem", position: 2, name: "TodoPomo", url: "https://tusharbasak97.github.io/todopomo/" },
        { "@type": "ListItem", position: 3, name: "Tic-Tac-Toe", url: "https://tusharbasak97.github.io/tic-tac-toe/" },
        { "@type": "ListItem", position: 4, name: "BVDB", url: "https://bvdb.vercel.app/" },
        { "@type": "ListItem", position: 5, name: "The Vayu Project", url: "https://vayu-azure.vercel.app/" },
        { "@type": "ListItem", position: 6, name: "Sapna Trading", url: "https://st-plum.vercel.app/" },
        { "@type": "ListItem", position: 7, name: "New Year Interactive Celebration", url: "https://new-year-delta-eight.vercel.app/" },
        { "@type": "ListItem", position: 8, name: "AuraStream", url: "https://aurastream-cyan.vercel.app/" },
        { "@type": "ListItem", position: 9, name: "Elyvix // Genesis", url: "https://elyvix.in" },
      ],
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${jakarta.variable} ${jetbrainsMono.variable} ${kaushanScript.variable}`}>
      <head>
        <link
          rel="preload"
          as="image"
          href="/assets/images/hero.webp"
          imageSrcSet="/assets/images/hero-sm.webp 512w, /assets/images/hero-md.webp 768w, /assets/images/hero.webp 1024w"
          imageSizes="(max-width: 640px) 256px, (max-width: 768px) 320px, 384px"
          fetchPriority="high"
        />
        <link
          rel="alternate"
          type="text/plain"
          href="/llms.txt"
          title="LLM Summary"
        />
        <script
          id="theme-color-initializer"
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var c=localStorage.getItem('portfolio-color-theme');if(c&&['color-1','color-2','color-3'].indexOf(c)!==-1){document.documentElement.setAttribute('data-theme-color',c);}else{document.documentElement.setAttribute('data-theme-color','color-1');}}catch(e){}})();`,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdData).replace(/</g, "\\u003c") }}
        />
      </head>
      <body className="w-full min-h-screen font-sans antialiased bg-background text-foreground transition-colors duration-300">
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange={false}
        >
          <Preloader />
          <LenisProvider>
            <div className="w-full min-h-screen">
              {children}
            </div>
          </LenisProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}