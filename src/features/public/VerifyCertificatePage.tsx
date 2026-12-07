import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Download, Search, ShieldCheck, XCircle } from 'lucide-react';
import { Footer } from '../../components/layout/Footer';
import { TopNav } from '../../components/layout/TopNav';
import { envConfig } from '../../config/env';
import { UNIVERSITY_DEFAULTS } from '../../config/university';
import { universityService } from '../../services/universityService';
import { useAppStore } from '../../stores/useAppStore';
import type { Certificate } from '../../types/domain';
import { formatLocalizedDate } from '../../utils/academic';
import { downloadCertificatePdf } from '../../utils/pdfCertificate';

export function VerifyCertificatePage() {
  const { code: routeCode } = useParams<{ code?: string }>();
  const navigate = useNavigate();
  const { snapshot } = useAppStore();

  const [lookupCode, setLookupCode] = useState(routeCode ?? '');
  const [searching, setSearching] = useState(false);
  const [searchedCode, setSearchedCode] = useState<string | null>(routeCode ?? null);
  const [result, setResult] = useState<Certificate | null>(null);

  const universityName = snapshot?.settings.universityName ?? UNIVERSITY_DEFAULTS.universityName;

  useEffect(() => {
    if (!routeCode) return;
    let active = true;
    setLookupCode(routeCode);
    setSearching(true);
    universityService.verifyCertificate(routeCode).then((cert) => {
      if (!active) return;
      setResult(cert);
      setSearchedCode(routeCode);
      setSearching(false);
    });
    return () => {
      active = false;
    };
  }, [routeCode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = lookupCode.trim();
    if (!cleaned) return;
    navigate(`/verify/${encodeURIComponent(cleaned)}`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <TopNav />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <div className="text-center">
          <ShieldCheck className="mx-auto h-10 w-10 text-blue-700 dark:text-blue-400" />
          <h1 className="mt-3 font-display text-3xl font-semibold">Official Credential Verification</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Enter a unique certificate identifier to confirm authenticity, completion date, and current standing in the {universityName} registry.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-8 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={lookupCode}
              onChange={(e) => setLookupCode(e.target.value)}
              placeholder="e.g. AGU-2026-INTR-EL98A2"
              aria-label="Certificate Verification ID"
              className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2.5 pr-4 pl-10 font-mono text-sm uppercase dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
          >
            {searching ? 'Checking...' : 'Verify Credential'}
          </button>
        </form>

        <div className="mt-3 text-center text-xs text-slate-500">
          Sample issued credential ID for testing:{' '}
          <button
            type="button"
            onClick={() => navigate('/verify/AGU-2026-INTR-EL98A2')}
            className="font-mono font-medium text-blue-700 underline dark:text-blue-400"
          >
            AGU-2026-INTR-EL98A2
          </button>
        </div>

        {/* Result Box */}
        {searchedCode && !searching && (
          <div className="mt-8 rounded-xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            {!result ? (
              <div className="flex items-start gap-4">
                <XCircle className="h-7 w-7 shrink-0 text-red-600" />
                <div>
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                    Credential Not Found
                  </h2>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                    No certificate matching <span className="font-mono font-semibold">{searchedCode}</span> exists in the university registry. Check the identifier carefully and try again.
                  </p>
                </div>
              </div>
            ) : result.status === 'revoked' ? (
              <div className="flex items-start gap-4">
                <AlertTriangle className="h-7 w-7 shrink-0 text-amber-600" />
                <div>
                  <h2 className="text-lg font-semibold text-amber-800 dark:text-amber-300">
                    Certificate Revoked
                  </h2>
                  <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                    Credential <span className="font-mono font-semibold">{result.certificateCode}</span> issued to{' '}
                    <strong>{result.studentNameSnapshot}</strong> for <strong>{result.courseTitleSnapshot}</strong> has been revoked by the Registrar.
                  </p>
                  {result.revocationReason && (
                    <p className="mt-2 text-xs text-slate-500">Reason: {result.revocationReason}</p>
                  )}
                </div>
              </div>
            ) : (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-7 w-7 text-emerald-600" />
                    <div>
                      <p className="text-xs font-semibold tracking-wide text-emerald-700 uppercase dark:text-emerald-400">
                        Verified Valid Credential
                      </p>
                      <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                        {result.courseTitleSnapshot}
                      </h2>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      downloadCertificatePdf(
                        result,
                        universityName,
                        `${envConfig.appUrl}/verify/${result.certificateCode}`
                      )
                    }
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                  >
                    <Download className="h-4 w-4" />
                    Download PDF
                  </button>
                </div>

                <dl className="mt-5 grid gap-4 sm:grid-cols-2 text-sm">
                  <div>
                    <dt className="text-xs text-slate-500">Recipient</dt>
                    <dd className="mt-0.5 font-semibold">{result.studentNameSnapshot}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Credential Identifier</dt>
                    <dd className="mt-0.5 font-mono font-semibold">{result.certificateCode}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Lead Faculty Instructor</dt>
                    <dd className="mt-0.5 font-medium">{result.instructorNameSnapshot}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Issue Date & Final Standing</dt>
                    <dd className="mt-0.5 tabular-nums font-medium">
                      {formatLocalizedDate(result.issuedAt)} · {result.finalGradePercent}%
                    </dd>
                  </div>
                </dl>
              </div>
            )}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
