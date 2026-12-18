import { Link } from "react-router-dom";
import Reveal from "@/components/Reveal";
import { SectionLabel } from "@/components/ca/ui";
import AdmissionsForm from "@/components/ca/AdmissionsForm";
import { useSeo } from "@/hooks/useSeo";

const Apply = () => {
  useSeo("Apply", "Apply to Crocs Academy, Lusaka, for the Founding Class 2027. Complete the student and parent application form for Admissions.");
  return (
    <>
      <section className="bg-forest text-ivory">
        <div className="container pt-40 pb-20 md:pb-24">
          <Reveal><SectionLabel>Founding Class 2027</SectionLabel></Reveal>
          <Reveal delay={100}><h1 className="mt-8 font-serif font-light text-5xl md:text-7xl lg:text-[88px] leading-[1.02]">Apply to Crocs Academy.</h1></Reveal>
          <Reveal delay={200}><p className="mt-8 max-w-xl text-ivory/75 text-lg">Complete the student and parent details below to submit your application. Submitting this form records your application; it is not an offer of admission.</p></Reveal>
        </div>
      </section>
      <section className="bg-ivory">
        <div className="container py-20 md:py-28 grid grid-cols-1 lg:grid-cols-12 gap-14">
          <aside className="lg:col-span-3 space-y-8 text-forest/75">
            <div><div className="label-caps text-antique">Where am I?</div><p className="mt-2">Application · Founding Class 2027</p></div>
            <div><div className="label-caps text-antique">What happens next?</div><p className="mt-2">The Admissions Team will review your application and contact you about next steps.</p></div>
            <div><div className="label-caps text-antique">Not ready to apply?</div><p className="mt-2"><Link to="/expression-of-interest" className="text-forest underline underline-offset-4 decoration-antique hover:text-croc">Register your interest</Link></p></div>
            <div><div className="label-caps text-antique">Who can I ask?</div><p className="mt-2"><Link to="/contact" className="text-forest underline underline-offset-4 decoration-antique hover:text-croc">Contact Admissions</Link></p></div>
          </aside>
          <div className="lg:col-span-8 lg:col-start-5">
            <AdmissionsForm kind="application" />
          </div>
        </div>
      </section>
    </>
  );
};

export default Apply;
