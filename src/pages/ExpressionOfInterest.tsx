import { Link } from "react-router-dom";
import Reveal from "@/components/Reveal";
import { SectionLabel } from "@/components/ca/ui";
import AdmissionsForm from "@/components/ca/AdmissionsForm";
import { useSeo } from "@/hooks/useSeo";

const ExpressionOfInterest = () => {
  useSeo("Expression of Interest", "Register your interest in Crocs Academy, Lusaka, for the Founding Class 2027. Share your child's details and your questions with Admissions.");
  return (
    <>
      <section className="bg-forest text-ivory">
        <div className="container pt-40 pb-20 md:pb-24">
          <Reveal><SectionLabel>Admissions 2027</SectionLabel></Reveal>
          <Reveal delay={100}><h1 className="mt-8 font-serif font-light text-5xl md:text-7xl lg:text-[88px] leading-[1.02]">Expression of Interest.</h1></Reveal>
          <Reveal delay={200}><p className="mt-8 max-w-xl text-ivory/75 text-lg">Tell us about your child and what you would like to know. This short form registers your interest; it is not a formal application and does not commit you to applying.</p></Reveal>
        </div>
      </section>
      <section className="bg-ivory">
        <div className="container py-20 md:py-28 grid grid-cols-1 lg:grid-cols-12 gap-14">
          <aside className="lg:col-span-3 space-y-8 text-forest/75">
            <div><div className="label-caps text-antique">Where am I?</div><p className="mt-2">First step · Register interest</p></div>
            <div><div className="label-caps text-antique">What happens next?</div><p className="mt-2">Your details are sent to the Admissions Team, who will contact you about your enquiry.</p></div>
            <div><div className="label-caps text-antique">Ready to apply?</div><p className="mt-2"><Link to="/apply" className="text-forest underline underline-offset-4 decoration-antique hover:text-croc">Start your application</Link></p></div>
          </aside>
          <div className="lg:col-span-8 lg:col-start-5">
            <AdmissionsForm kind="interest" />
          </div>
        </div>
      </section>
    </>
  );
};

export default ExpressionOfInterest;
