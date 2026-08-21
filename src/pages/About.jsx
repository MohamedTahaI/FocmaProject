import Hero from '../components/Hero'
import TestimonialSlider from '../components/TestimonialSlider'

const features = [
  { icon: 'truck.svg', title: 'Fast & Free Shipping', text: 'Donec vitae odio quis nisl dapibus malesuada. Nullam ac aliquet velit. Aliquam vulputate.' },
  { icon: 'bag.svg', title: 'Easy to Shop', text: 'Donec vitae odio quis nisl dapibus malesuada. Nullam ac aliquet velit. Aliquam vulputate.' },
  { icon: 'support.svg', title: '24/7 Support', text: 'Donec vitae odio quis nisl dapibus malesuada. Nullam ac aliquet velit. Aliquam vulputate.' },
  { icon: 'return.svg', title: 'Hassle Free Returns', text: 'Donec vitae odio quis nisl dapibus malesuada. Nullam ac aliquet velit. Aliquam vulputate.' },
]

const team = [
  { img: 'person_1.jpg', first: 'Lawson', last: 'Arnold' },
  { img: 'person_2.jpg', first: 'Jeremy', last: 'Walker' },
  { img: 'person_3.jpg', first: 'Patrik', last: 'White' },
  { img: 'person_4.jpg', first: 'Kathryn', last: 'Ryan' },
]

function About() {
  return (
    <>
      <Hero
        title="About Us"
        subtitle="Donec vitae odio quis nisl dapibus malesuada. Nullam ac aliquet velit. Aliquam vulputate velit imperdiet dolor tempor tristique."
        showButtons
        showImage
      />

      <div className="why-choose-section">
        <div className="container">
          <div className="row justify-content-between align-items-center">
            <div className="col-lg-6">
              <h2 className="section-title">Why Choose Us</h2>
              <p>Donec vitae odio quis nisl dapibus malesuada. Nullam ac aliquet velit. Aliquam vulputate velit imperdiet dolor tempor tristique.</p>

              <div className="row my-5">
                {features.map((f) => (
                  <div className="col-6 col-md-6" key={f.title}>
                    <div className="feature">
                      <div className="icon">
                        <img src={`/images/${f.icon}`} alt="Image" className="imf-fluid" />
                      </div>
                      <h3>{f.title}</h3>
                      <p>{f.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="col-lg-5">
              <div className="img-wrap">
                <img src="/images/why-choose-us-img.jpg" alt="Image" className="img-fluid" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="untree_co-section">
        <div className="container">
          <div className="row mb-5">
            <div className="col-lg-5 mx-auto text-center">
              <h2 className="section-title">Our Team</h2>
            </div>
          </div>

          <div className="row">
            {team.map((member) => (
              <div className="col-12 col-md-6 col-lg-3 mb-5 mb-md-0" key={member.first}>
                <img src={`/images/${member.img}`} className="img-fluid mb-5" alt={`${member.first} ${member.last}`} />
                <h3><a href="#"><span>{member.first}</span> {member.last}</a></h3>
                <span className="d-block position mb-4">CEO, Founder, Atty.</span>
                <p>Separated they live in.
                  Separated they live in Bookmarksgrove right at the coast of the Semantics, a large language ocean.</p>
                <p className="mb-0"><a href="#" className="more dark">Learn More <span className="icon-arrow_forward"></span></a></p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <TestimonialSlider beforeFooter />
    </>
  )
}

export default About
