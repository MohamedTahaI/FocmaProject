import Hero from '../components/Hero'
import TestimonialSlider from '../components/TestimonialSlider'

const posts = [
  { img: 'post-1.jpg', title: 'First Time Home Owner Ideas', author: 'Kristin Watson', date: 'Dec 19, 2021' },
  { img: 'post-2.jpg', title: 'How To Keep Your Furniture Clean', author: 'Robert Fox', date: 'Dec 15, 2021' },
  { img: 'post-3.jpg', title: 'Small Space Furniture Apartment Ideas', author: 'Kristin Watson', date: 'Dec 12, 2021' },
]

const allPosts = [...posts, ...posts, ...posts]

function Blog() {
  return (
    <>
      <Hero
        title="Blog"
        subtitle="Donec vitae odio quis nisl dapibus malesuada. Nullam ac aliquet velit. Aliquam vulputate velit imperdiet dolor tempor tristique."
        showButtons
        showImage
      />

      <div className="blog-section">
        <div className="container">
          <div className="row">
            {allPosts.map((post, i) => (
              <div className="col-12 col-sm-6 col-md-4 mb-5" key={i}>
                <div className="post-entry">
                  <a href="#" className="post-thumbnail"><img src={`/images/${post.img}`} alt="Image" className="img-fluid" /></a>
                  <div className="post-content-entry">
                    <h3><a href="#">{post.title}</a></h3>
                    <div className="meta">
                      <span>by <a href="#">{post.author}</a></span> <span>on <a href="#">{post.date}</a></span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <TestimonialSlider beforeFooter />
    </>
  )
}

export default Blog
