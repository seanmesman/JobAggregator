import type * as React from 'react';
import { useState } from 'react';
import { Layout } from '../components/Layout';
import { useAuth } from '../context/AuthContext';

export function ProfilePage() {
    const { user, profile, updateProfile } = useAuth();

    // States
    const [firstName, setFirstName] = useState(user?.firstName ?? '');
    const [lastName, setLastName] = useState(user?.lastName ?? '');
    const [bio, setBio] = useState(profile?.bio ?? '');
    const [city, setCity] = useState(profile?.city ?? '');
    const [skills, setSkills] = useState(profile?.skills ?? []);
    const [skillInput, setSkillInput] = useState('');
    const [languages, setLanguages] = useState(profile?.languages ?? []);
    const [langInput, setLangInput] = useState('');

    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);

    const addSkill = () => {
        const v = skillInput.trim();
        if (v && !skills.includes(v)) setSkills((p) => [...p, v]);
        setSkillInput('');
    };
    const removeSkill = (i: number) => setSkills((p) => p.filter((_, idx) => idx !== i));

    const addLang = () => {
        const v = langInput.trim();
        if (v && !languages.includes(v)) setLanguages((p) => [...p, v]);
        setLangInput('');
    };
    const removeLang = (i: number) => setLanguages((p) => p.filter((_, idx) => idx !== i));

    const handleSave = async () => {
        setSaving(true);
        try {
            await updateProfile({
                firstName,
                lastName,
                bio,
                city,
                languages,
                skills,
            });
            setSaved(true);
            setTimeout(() => setSaved(false), 2000);
        } catch (err) {
            console.error(err);
        } finally {
            setSaving(false);
        }
    };

    return (
        <Layout>
            <div className="page-header">
                <div>
                    <div className="page-title">Mon Profil</div>
                    <div className="page-subtitle">{user?.email}</div>
                </div>
            </div>

            <div className="profile-layout" style={{ maxWidth: 800, margin: '0 auto' }}>
                <div className="profile-section">
                    <div className="profile-section-title">Informations personnelles</div>
                    <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
                        <div style={{ flex: 1 }}>
                            <label className="input-label" style={{ fontSize: 12, marginBottom: 4 }}>
                                Prénom
                            </label>
                            <input className="input-field" placeholder="Prénom" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
                        </div>
                        <div style={{ flex: 1 }}>
                            <label className="input-label" style={{ fontSize: 12, marginBottom: 4 }}>
                                Nom
                            </label>
                            <input className="input-field" placeholder="Nom" value={lastName} onChange={(e) => setLastName(e.target.value)} />
                        </div>
                    </div>
                    <div style={{ marginBottom: 12 }}>
                        <label className="input-label" style={{ fontSize: 12, marginBottom: 4 }}>
                            Ville
                        </label>
                        <input className="input-field" placeholder="Ex: Paris, Lyon..." value={city} onChange={(e) => setCity(e.target.value)} />
                    </div>
                    <label className="input-label" style={{ fontSize: 12, marginBottom: 4 }}>
                        Bio professionnelle
                    </label>
                    <textarea className="input-field" placeholder="Votre bio professionnelle..." value={bio} onChange={(e) => setBio(e.target.value)} style={{ minHeight: 100, resize: 'vertical' }} />
                </div>

                <div className="profile-section" style={{ marginTop: 24 }}>
                    <div className="profile-section-title">Compétences techniques</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                        {skills.map((s, i) => (
                            <div key={i} className="skill-chip">
                                {s}
                                <button className="skill-remove" onClick={() => removeSkill(i)}>
                                    ×
                                </button>
                            </div>
                        ))}
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                        <input
                            className="input-field"
                            placeholder="Ex: React, Python, Docker..."
                            value={skillInput}
                            onChange={(e) => setSkillInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSkill())}
                            style={{ padding: '10px 14px', fontSize: 14 }}
                        />
                        <button className="btn-small" onClick={addSkill}>
                            + Ajouter
                        </button>
                    </div>
                </div>

                <div className="profile-section" style={{ marginTop: 24 }}>
                    <div className="profile-section-title">Langues</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                        {languages.map((l, i) => (
                            <div key={i} className="skill-chip">
                                {l}
                                <button className="skill-remove" onClick={() => removeLang(i)}>
                                    ×
                                </button>
                            </div>
                        ))}
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                        <input
                            className="input-field"
                            placeholder="Ex: Français, Anglais..."
                            value={langInput}
                            onChange={(e) => setLangInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addLang())}
                            style={{ flex: 1 }}
                        />
                        <button className="btn-small" onClick={addLang}>
                            + Ajouter
                        </button>
                    </div>
                </div>

                <div style={{ marginTop: 32, textAlign: 'right' }}>
                    <button className="btn-pill" onClick={handleSave} disabled={saving} style={{ width: 'auto', padding: '12px 30px' }}>
                        {saving ? 'Sauvegarde...' : saved ? '✓ Profil sauvegardé !' : 'Sauvegarder mon profil'}
                    </button>
                </div>
            </div>
            <div style={{ height: 32 }} />
        </Layout>
    );
}
