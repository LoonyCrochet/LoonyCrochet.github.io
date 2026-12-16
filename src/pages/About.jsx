import './About.css'
import logo from '../../loonycrochet.png'

function About() {
    return (
        <main className="about-page" id="aboutPage">
            <section className="about-hero">
                <div className="about-hero-content">
                    <img
                        src={logo}
                        alt="LOONYCROCHET"
                        className="site-logo site-logo--hero"
                    />

                    <p className="about-description">
                        Your cosy introduction goes here...
                    </p>
                </div>

                <div className="about-hero-image">
                    {/* Add a lovely crochet photo here */}
                </div>
            </section>


            {/* SECTION 2: Little statistics */}
            <section className="about-stats">
                <h2>A LITTLE BIT ABOUT US</h2>

                <div className="stats-container">

                    <article className="stat-card">
                        <span className="stat-number">00</span>
                        <p className="stat-label">Crochets delivered</p>
                    </article>

                    <article className="stat-card">
                        <span className="stat-number">00</span>
                        <p className="stat-label">YOUR SECOND STAT</p>
                    </article>

                    <article className="stat-card">
                        <span className="stat-number">00</span>
                        <p className="stat-label">YOUR THIRD STAT</p>
                    </article>

                </div>
            </section>


            {/* SECTION 3: Our story */}
            
            <section className="about-story">
                <div className="about-story-image">
                    {/* Add a photo here */}
                </div>

                <div className="about-story-content">
                    <p className="about-eyebrow">OUR STORY</p>
                    <h2>HOW IT ALL BEGAN</h2>

                    <p>
                        Tell your story here...
                    </p>

                    <p>
                        Add another paragraph here...
                    </p>
                </div>
            </section>


            {/* SECTION 4: What makes us special */}
            <section className="about-values">
                <p className="about-eyebrow">THE LITTLE THINGS</p>
                <h2>WHAT MAKES US, US?</h2>

                <div className="values-container">

                    <article className="value-card">
                        {/* Add an icon or decoration */}
                        <h3>FIRST THING</h3>
                        <p>Your description goes here...</p>
                    </article>

                    <article className="value-card">
                        {/* Add an icon or decoration */}
                        <h3>SECOND THING</h3>
                        <p>Your description goes here...</p>
                    </article>

                    <article className="value-card">
                        {/* Add an icon or decoration */}
                        <h3>THIRD THING</h3>
                        <p>Your description goes here...</p>
                    </article>

                </div>
            </section>


            {/* SECTION 5: Closing message */}
            <section className="about-ending">
                <h2>YOUR FINAL HEARTWARMING MESSAGE</h2>

                <p>
                    Leave visitors with something lovely...
                </p>

                <a href="/#products" className="about-button">
                    EXPLORE OUR PRODUCTS
                </a>
            </section>

        </main>
    )
}

export default About
