import './About.css'
import logo from '../../loonycrochet.png'
import cousinCats from '../assets/pictures/cousinCats.jpg'
import droolingCat from '../assets/pictures/droolingCat.jpg'
import heartIcon from '../assets/icons/favourite.svg'
import groupIcon from '../assets/icons/group.svg'
import cartIcon from '../assets/icons/shoppingBag.svg'

import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

function About() {
    const [stats, setStats] = useState({})

useEffect(() => {
    async function fetchStats() {
        const { data, error } = await supabase
            .from('site_stats')
            .select('key, value')

        if (error) {
            console.error('Error fetching site stats:', error)
            return
        }

        const statsObject = Object.fromEntries(
            data.map((stat) => [stat.key, Number(stat.value)])
        )

        setStats(statsObject)
        }

        fetchStats()
    }, [])
    return (
        <main className="about-page" id="aboutPage">
            <section className="about-hero">
                <div className="about-hero-content">
                    <img
                        src={logo}
                        alt="LOONYCROCHET"
                        className="site-logo site-logo--hero"
                    />
                    <section />
                    <h2 className="about-description">
                        We just some cousins creating<br/>crochet for fun, you know? 
                    </h2>
                </div>

                <div className="about-hero-image">
                    <img src = {cousinCats} alt = "Cousin Cats!"></img>
                </div>
            </section>


            {/* SECTION 2: Little statistics */}
            <section className="about-stats">
                <h2>A LITTLE BIT ABOUT US</h2>

                <div className="stats-container">

                    <article className="stat-card">
                        <span className="stat-number">{stats.orders ?? '-'}</span>
                        <p className="stat-label">Crochets Ordered</p>
                    </article>

                    <article className="stat-card">
                        <span className="stat-number">{stats.products ?? '-'}</span>
                        <p className="stat-label">Total Products for Sale</p>
                    </article>

                    <article className="stat-card">
                        <span className="stat-number">{stats.locations ?? '-'}</span>
                        <p className="stat-label"># of Locations we deliver to</p>
                    </article>

                </div>
            </section>


            {/* SECTION 3: Our story */}
            
            <section className="about-story">
                <div className="about-story-image">
                    <img src = {droolingCat} alt = "Drooling Cats!"></img>
                </div>

                <div className="about-story-content">
                    <p className="about-eyebrow">OUR STORY</p>
                    <h2>HOW IT ALL BEGAN</h2>

                    <p>
                        For us, it began when the Founder (and technically my Boss..), Moon started Crocheting as a hobby. She was also learning Web Development at school at that time. It was always rather interesting to see her create little products. She always wanted an opportunity to sell her creations to someone. She used to create mockup websites, which weren't rather good... but they showed her true passion to creation.
                    </p>

                    <p>
                        That opportunity later came up, when two customers from across the state ordered her first products! Excited, she invited her closest cousins to join the cause! Create products as a mean of practice and as a hobby and earn MONEY for fun! It may not be a <i>true 'bizness'</i> but to us, its our first step to the most fundamental thing in these times: <b>Creation</b>.
                    </p>
                </div>
            </section>


            {/* SECTION 4: What makes us special */}
            <section className="about-values">
                <p className="about-eyebrow">THE LITTLE THINGS</p>
                <h2>WHAT MAKES US, US?</h2>

                <div className="values-container">

                    <article className="value-card">
                        <img src = {heartIcon} />
                        <h3>Handmade with LOVE!</h3>
                        <p>The term may be overused, but all our products are handmade from real people!</p>
                    </article>

                    <article className="value-card">
                        <img src = {groupIcon} />
                        <h3>Care on your Purchase!</h3>
                        <p>Your purchase is handled by your affiliate with care!</p>
                    </article>

                    <article className="value-card">
                        <img src = {cartIcon} />
                        <h3>Customer Flexibility!</h3>
                        <p>Add customer notes and communicate with your affiliate, for certain additions and flexiblities to your order!</p>
                    </article>

                </div>
            </section>


            {/* SECTION 5: Closing message */}
            <section className="about-ending">
                <h2>Thanks for reading!</h2>

                <p>
                    Now, I force you to click the button below &gt;:)
                </p>

                <a href="/#products" className="about-button">
                    EXPLORE OUR PRODUCTS
                </a>
            </section>

        </main>
    )
}

export default About
