import { API_BASE, isDemoMode } from "./api.js";

export const ThreatIntel = (() => {

  const MITRE_STIX_URL =
    "https://raw.githubusercontent.com/mitre-attack/attack-stix-data/master/enterprise-attack/enterprise-attack.json";

  let mitreIndex = null; // Map<techniqueId, name>

  async function loadMitreData() {
    if (mitreIndex) return mitreIndex;

    try {
      const res = await fetch(MITRE_STIX_URL);
      if (!res.ok) throw new Error(`MITRE fetch failed: ${res.status}`);
      const data = await res.json();

      mitreIndex = new Map();

      data.objects
        .filter(obj => obj.type === "attack-pattern")
        .forEach(obj => {
          const extId = obj.external_references?.find(
            r => r.source_name === "mitre-attack"
          )?.external_id;
          if (extId) mitreIndex.set(extId, obj.name);
        });

      return mitreIndex;
    } catch (err) {
      console.error("MITRE STIX load failed, falling back to static names:", err);
      mitreIndex = new Map(); // empty fallback, static names stay as-is
      return mitreIndex;
    }
  }

  // Illustrative placeholders shown ONLY when the backend (and its OTX proxy)
  // is unavailable. Clearly labelled so they are never mistaken for live intel.
  const SAMPLE_PULSES = [
    {
      name: "[Sample] Spearphishing campaign targeting finance",
      adversary: "Lazarus Group",
      description: "Simulated entry for demo mode. Run the backend with an OTX API key for live pulses."
    },
    {
      name: "[Sample] Credential harvesting against government mail",
      adversary: "APT28",
      description: "Simulated entry for demo mode. Run the backend with an OTX API key for live pulses."
    },
    {
      name: "[Sample] Cloud reconnaissance and valid-account abuse",
      adversary: "APT29",
      description: "Simulated entry for demo mode. Run the backend with an OTX API key for live pulses."
    }
  ];

  async function getLivePulses(limit = 5) {
    if (isDemoMode()) return SAMPLE_PULSES.slice(0, limit);
    try {
      const res = await fetch(`${API_BASE}/api/threat-intel/pulses?limit=${limit}`);
      if (!res.ok) throw new Error(`Backend fetch failed: ${res.status}`);
      const data = await res.json();
      return data.pulses;
    } catch (err) {
      console.warn("Live pulse fetch failed, showing sample pulses:", err);
      return SAMPLE_PULSES.slice(0, limit);
    }
  }

  const groups = [
{
  name: "Lazarus Group",

  alias: "Hidden Cobra",

  origin: "North Korea",

  type: "State-Sponsored APT",

  threatLevel: "HIGH",

  score: 92,

  targetSectors: [
    "Financial",
    "Cryptocurrency",
    "Government"
  ],

  campaign: "Operation DreamJob",

  objective:
    "Steal cryptocurrency assets through social engineering and malware deployment.",

  techniques: [
    {
      id: "T1566.001",
      name: "Spearphishing Attachment",
      tactic: "Initial Access"
    },

    {
      id: "T1059",
      name: "Command and Scripting Interpreter",
      tactic: "Execution"
    },

    {
      id: "T1486",
      name: "Data Encrypted for Impact",
      tactic: "Impact"
    }

  ],

  confidence: 92,

  lastActivity:
    "New phishing infrastructure observed",

  malware: [
    "AppleJeus",
    "Volgmer",
    "Manuscrypt"
  ],

  sources: [
    "MITRE ATT&CK",
    "CISA",
    "CrowdStrike"
  ]
},
{
  name: "APT28",

  alias: "Fancy Bear",

  origin: "Russia",

  type: "State-Sponsored APT",

  threatLevel: "HIGH",

  score: 88,

  targetSectors: [
    "Government",
    "Military",
    "NATO"
  ],

  campaign: "Operation Ghostwriter",

  objective:
    "Conduct influence operations and steal government credentials through phishing campaigns.",

  techniques: [

    {
      id: "T1566",
      name: "Phishing",
      tactic: "Initial Access"
    },

    {
      id: "T1204",
      name: "User Execution",
      tactic: "Execution"
    },

    {
      id: "T1059",
      name: "Command and Scripting Interpreter",
      tactic: "Execution"
    }

  ],

  confidence: 89,

  lastActivity:
    "Government credential harvesting campaign observed",

  malware: [
    "X-Agent",
    "Zebrocy",
    "Sednit"
  ],

  sources: [
    "MITRE ATT&CK",
    "Microsoft",
    "CISA"
  ]
},

{
  name: "APT29",

  alias: "Cozy Bear",

  origin: "Russia",

  type: "State-Sponsored APT",

  threatLevel: "MEDIUM",

  score: 83,

  targetSectors: [
    "Government",
    "Healthcare",
    "Technology"
  ],

  campaign: "SolarWinds",

  objective:
    "Maintain long-term persistence inside high-value networks to collect strategic intelligence.",

  techniques: [

    {
      id: "T1078",
      name: "Valid Accounts",
      tactic: "Persistence"
    },

    {
      id: "T1190",
      name: "Exploit Public-Facing Application",
      tactic: "Initial Access"
    },

    {
      id: "T1027",
      name: "Obfuscated Files or Information",
      tactic: "Defense Evasion"
    }

  ],

  confidence: 85,

  lastActivity:
    "Cloud infrastructure reconnaissance detected",

  malware: [
    "SUNBURST",
    "GoldMax",
    "EnvyScout"
  ],

  sources: [
    "MITRE ATT&CK",
    "Microsoft",
    "CISA"
  ]
},
  
  ];

  async function enrichTechniquesWithMitre(techniques = []) {
    if (!Array.isArray(techniques)) return [];

    const index = await loadMitreData();
    return techniques.map(t => ({ ...t, name: index.get(t.id) || t.name }));
  }

  function getLatestAttacks() {
    return groups.map(g => g.lastActivity);
  }

  function getTopGroups(limit = 3) {
    return [...groups]
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }

  return {
    loadMitreData,
    enrichTechniquesWithMitre,
    getLatestAttacks,
    getTopGroups,
    getLivePulses
  };

})();
