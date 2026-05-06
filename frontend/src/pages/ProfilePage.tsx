import { useState } from "react";
import { Layout } from "../components/Layout";
import { useAuth } from "../context/AuthContext";

const WORK_MODES = ["Présentiel", "Hybride", "Full Remote"];
const CONTRACT_TYPES = ["CDI", "CDD", "Freelance", "Alternance", "Stage"];
const LANG_LEVELS = ["Débutant", "Intermédiaire", "Courant", "Natif"];

export function ProfilePage() {
    const { user, profile, updateProfile } = useAuth();
    const [skills, setSkills] = useState(profile?.skills ?? []);
    const [skillInput, setSkillInput] = useState("");
    const [languages, setLanguages] = useState(profile?.languages ?? []);
    const [langInput, setLangInput] = useState("");
    const [langLevel, setLangLevel] = useState("Courant");
    const [workModes, setWorkModes] = useState(profile?.workModes ?? []);
    const [contracts, setContracts] = useState(profile?.contracts ?? []);
    const [city, setCity] = useState(profile?.city ?? "");
    const [salaryMin, setSalaryMin] = useState(profile?.salaryMin ?? 35);
    const [salaryMax, setSalaryMax] = useState(profile?.salaryMax ?? 60);
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);

    const addSkill = () => {
        const v = skillInput.trim();
        if (v && !skills.includes(v)) setSkills((p) => [...p, v]);
        setSkillInput("");
    };
    const removeSkill = (i: number) => setSkills((p) => p.filter((_, idx) => idx !== i));
    const addLang = () => {
        const v = langInput.trim();
        if (v) setLanguages((p) => [...p, { lang: v, level: langLevel }]);
        setLangInput("");
    };
    const removeLang = (i: number) => setLanguages((p) => p.filter((_, idx) => idx !== i));
    const togglePref = (list: string[], setter: (v: string[]) => void, val: string) =>
        setter(list.includes(val) ? list.filter((v) => v !== val) : [...list, val]);

    const handleSave = async () => {
        setSaving(true);
        try {
            await updateProfile({ skills, languages, workModes, contracts, city, salaryMin, salaryMax });
            setSaved(true);
            setTimeout(() => setSaved(false), 2000);
        } catch (err) { console.error(err); }
        finally { setSaving(false); }
    };

    return (
        <Layout>
            <div className="page-header">
                <div>
                    <div className="page-title">Mon Profil</div>
                    <div className="page-subtitle">{user?.firstName} {user?.lastName} · {user?.email}</div>
                </div>
            </div>

            <div className="profile-layout">
                {/* LEFT COLUMN */}
                <div>
                    <div className="profile-section">
                        <div className="profile-section-title">Compétences techniques</div>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
                            {skills.map((s, i) => (
                                <div key={i} className="skill-chip">
                                    {s}
                                    <button className="skill-remove" onClick={() => removeSkill(i)}>×</button>
                                </div>
                            ))}
                        </div>
                        <div style={{ display: "flex", gap: 8 }}>
                            <input className="input-field" placeholder="Ex: React, Python, Docker..."
                                value={skillInput} onChange={(e) => setSkillInput(e.target.value)}
                                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addSkill())}
                                style={{ padding: "10px 14px", fontSize: 14 }} />
                            <button className="btn-small" onClick={addSkill}>+ Ajouter</button>
                        </div>
                    </div>

                    <div className="profile-section" style={{ marginTop: 16 }}>
                        <div className="profile-section-title">Langues</div>
                        {languages.map((l, i) => (
                            <div key={i} className="lang-row">
                                <div className="lang-tag"><div>{l.lang}</div><div className="lang-level">{l.level}</div></div>
                                <button className="lang-remove" onClick={() => removeLang(i)}>×</button>
                            </div>
                        ))}
                        <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                            <input className="input-field" placeholder="Langue..." value={langInput}
                                onChange={(e) => setLangInput(e.target.value)}
                                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addLang())}
                                style={{ flex: 2, padding: "10px 12px", fontSize: 14 }} />
                            <select className="input-field" value={langLevel} onChange={(e) => setLangLevel(e.target.value)}
                                style={{ flex: 1.5, padding: "10px 10px", fontSize: 13 }}>
                                {LANG_LEVELS.map((l) => <option key={l}>{l}</option>)}
                            </select>
                            <button className="btn-small" onClick={addLang}>+</button>
                        </div>
                    </div>

                    <div className="profile-section" style={{ marginTop: 16 }}>
                        <div className="profile-section-title">Ville souhaitée</div>
                        <input className="input-field" placeholder="Ex: Paris, Lyon, Toulouse..."
                            value={city} onChange={(e) => setCity(e.target.value)} />
                    </div>
                </div>

                {/* RIGHT COLUMN */}
                <div>
                    <div className="profile-section">
                        <div className="profile-section-title">Mode de travail</div>
                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                            {WORK_MODES.map((m) => (
                                <button key={m} className={`pref-chip ${workModes.includes(m) ? "active" : ""}`}
                                    onClick={() => togglePref(workModes, setWorkModes, m)}>{m}</button>
                            ))}
                        </div>
                    </div>

                    <div className="profile-section" style={{ marginTop: 16 }}>
                        <div className="profile-section-title">Contrat souhaité</div>
                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                            {CONTRACT_TYPES.map((c) => (
                                <button key={c} className={`pref-chip ${contracts.includes(c) ? "active" : ""}`}
                                    onClick={() => togglePref(contracts, setContracts, c)}>{c}</button>
                            ))}
                        </div>
                    </div>

                    <div className="profile-section" style={{ marginTop: 16 }}>
                        <div className="profile-section-title">Salaire souhaité (k€/an)</div>
                        <div style={{ display: "flex", gap: 16 }}>
                            <div style={{ flex: 1 }}>
                                <div style={{ fontSize: 11, color: "#888", marginBottom: 6 }}>Minimum</div>
                                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                    <input className="input-field" type="number" min={20} max={200} value={salaryMin}
                                        onChange={(e) => setSalaryMin(Number(e.target.value))} style={{ padding: "10px 12px" }} />
                                    <span style={{ fontSize: 12, color: "#888", whiteSpace: "nowrap" }}>k€</span>
                                </div>
                            </div>
                            <div style={{ flex: 1 }}>
                                <div style={{ fontSize: 11, color: "#888", marginBottom: 6 }}>Maximum</div>
                                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                    <input className="input-field" type="number" min={20} max={200} value={salaryMax}
                                        onChange={(e) => setSalaryMax(Number(e.target.value))} style={{ padding: "10px 12px" }} />
                                    <span style={{ fontSize: 12, color: "#888", whiteSpace: "nowrap" }}>k€</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div style={{ marginTop: 20 }}>
                        <button className="btn-pill" onClick={handleSave} disabled={saving}>
                            {saving ? "Sauvegarde..." : saved ? "✓ Profil sauvegardé !" : "Sauvegarder mon profil"}
                        </button>
                    </div>
                </div>
            </div>
            <div style={{ height: 32 }} />
        </Layout>
    );
}