import React, { useEffect, useMemo, useState } from "react";

const products = [
  { id:"brownie-classic", name:"Classic Fudge Brownie", category:"Brownies", price:120, description:"Deep cocoa, a soft centre and a delicate crackled top.", tag:"Bestseller", image:"https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=900&q=85" },
  { id:"brownie-walnut", name:"Walnut Brownie", category:"Brownies", price:145, description:"Rich chocolate brownie finished with toasted walnuts.", tag:"House favourite", image:"https://images.unsplash.com/photo-1589375025852-7f3c8e8c3a6c?auto=format&fit=crop&w=900&q=85" },
  { id:"brownie-salted", name:"Salted Caramel Brownie", category:"Brownies", price:155, description:"Silky caramel, dark chocolate and a little sea salt.", tag:"Signature", image:"https://images.unsplash.com/photo-1614088685112-0a760b71a3c8?auto=format&fit=crop&w=900&q=85" },
  { id:"cake-chocolate", name:"Midnight Chocolate Cake", category:"Cakes", price:850, description:"Layers of chocolate sponge and smooth ganache.", tag:"Celebration pick", image:"https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=900&q=85" },
  { id:"cake-vanilla", name:"Vanilla Berry Cake", category:"Cakes", price:920, description:"Light vanilla layers with seasonal berry filling.", tag:"Fresh & light", image:"https://images.unsplash.com/photo-1565958011703-44f9829ba187?auto=format&fit=crop&w=900&q=85" },
  { id:"cake-redvelvet", name:"Velvet Cream Cake", category:"Cakes", price:950, description:"Soft cocoa sponge with a delicate cream-cheese finish.", tag:"Celebration pick", image:"https://images.unsplash.com/photo-1586788680434-30d324b2d46f?auto=format&fit=crop&w=900&q=85" }
];

const money = value => new Intl.NumberFormat("en-IN", { style:"currency", currency:"INR", maximumFractionDigits:0 }).format(value);
const todayIndia = () => new Intl.DateTimeFormat("en-CA", { timeZone:"Asia/Kolkata", year:"numeric", month:"2-digit", day:"2-digit" }).format(new Date());

function App() {
  const [cart, setCart] = useState({});
  const [category, setCategory] = useState("All");
  const [cartOpen, setCartOpen] = useState(false);
  const [orderBusy, setOrderBusy] = useState(false);
  const [eventBusy, setEventBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [eventNotice, setEventNotice] = useState("");
  const [clock, setClock] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const update = () => setClock(new Intl.DateTimeFormat("en-IN", {
      timeZone:"Asia/Kolkata", weekday:"short", day:"2-digit", month:"short",
      hour:"2-digit", minute:"2-digit", hour12:true
    }).format(new Date()));
    update();
    const timer = setInterval(update, 30000);
    return () => clearInterval(timer);
  }, []);

  const cartItems = useMemo(() => products.filter(p => cart[p.id] > 0).map(p => ({...p, quantity:cart[p.id]})), [cart]);
  const total = cartItems.reduce((sum, p) => sum + p.price * p.quantity, 0);
  const visibleProducts = category === "All" ? products : products.filter(p => p.category === category);

  const changeQty = (id, delta) => setCart(old => {
    const next = {...old, [id]:Math.max(0, Math.min(20, (old[id] || 0) + delta))};
    if (!next[id]) delete next[id];
    return next;
  });

  async function submitOrder(event) {
    event.preventDefault();
    setNotice("");
    const form = new FormData(event.currentTarget);
    const payload = {
      customerName:form.get("customerName"), phone:form.get("phone"), email:form.get("email"),
      pickupDate:form.get("pickupDate"), pickupTime:form.get("pickupTime"),
      items:cartItems.map(p => ({id:p.id, name:p.name, quantity:p.quantity, price:p.price})),
      website:form.get("website") || ""
    };
    setOrderBusy(true);
    try {
      const response = await fetch("/api/orders", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(payload)});
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Order could not be submitted.");
      setNotice(`${result.message} Reference: ${result.reference}`);
      setCart({});
      event.currentTarget.reset();
    } catch (error) { setNotice(error.message || "Please try again."); }
    finally { setOrderBusy(false); }
  }

  async function submitEvent(event) {
    event.preventDefault();
    setEventNotice("");
    const form = new FormData(event.currentTarget);
    const payload = {
      customerName:form.get("eventName"), phone:form.get("eventPhone"), email:form.get("eventEmail"),
      eventType:form.get("eventType"), eventDate:form.get("eventDate"), eventTime:form.get("eventTime"),
      guests:Number(form.get("guests")), message:form.get("message") || "", website:form.get("website") || ""
    };
    setEventBusy(true);
    try {
      const response = await fetch("/api/events", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(payload)});
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Enquiry could not be submitted.");
      setEventNotice(`${result.message} Reference: ${result.reference}`);
      event.currentTarget.reset();
    } catch (error) { setEventNotice(error.message || "Please try again."); }
    finally { setEventBusy(false); }
  }

  return <div className="site-shell">
    <div className="topline"><span>HANDCRAFTED WITH CARE · BAKED FRESH</span><span>{clock} IST</span></div>
    <header className="header">
      <a className="brand" href="#home" aria-label="Coffee Tales home"><span className="brand-mark">CT</span><span>COFFEE <i>TALES</i><small>BAKES · BREWS · CELEBRATIONS</small></span></a>
      <button className="mobile-menu" onClick={()=>setMenuOpen(!menuOpen)} aria-label="Toggle navigation">☰</button>
      <nav className={menuOpen ? "nav nav-open" : "nav"}>
        <a href="#home" onClick={()=>setMenuOpen(false)}>Home</a><a href="#story" onClick={()=>setMenuOpen(false)}>Our story</a>
        <a href="#menu" onClick={()=>setMenuOpen(false)}>Menu</a><a href="#celebrate" onClick={()=>setMenuOpen(false)}>Celebrations</a>
        <a href="#contact" onClick={()=>setMenuOpen(false)}>Contact</a>
      </nav>
      <button className="cart-button" onClick={()=>setCartOpen(true)}>Your bag <span>{cartItems.reduce((s,p)=>s+p.quantity,0)}</span></button>
    </header>

    <main>
      <section className="hero" id="home">
        <div className="hero-copy reveal">
          <p className="eyebrow">A LITTLE MOMENT OF HAPPINESS</p>
          <h1>Good days<br/>begin with <em>something sweet.</em></h1>
          <p className="hero-text">Thoughtfully baked brownies and beautiful cakes, made to turn everyday moments into favourite memories.</p>
          <div className="hero-actions"><a className="button button-light" href="#menu">Explore the menu <span>↗</span></a><a className="text-link" href="#celebrate">Plan a celebration</a></div>
          <div className="hero-note"><span className="tiny-line"></span> SMALL BATCHES. BIG HEART.</div>
        </div>
        <div className="hero-image-wrap"><img className="hero-image" src="https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=1400&q=90" alt="Rich chocolate brownie" /><div className="image-stamp">BAKED<br/><b>WITH LOVE</b><br/>DAILY</div></div>
        <div className="hero-side">COFFEE TALES · SWEET STORIES · COFFEE TALES</div>
      </section>

      <section className="quote-band"><span>“A little sweetness can change the shape of a day.”</span><span>“Make room for moments worth remembering.”</span></section>

      <section className="intro section-light" id="story">
        <div className="section-kicker">01 / OUR STORY</div><div><h2>Made slowly.<br/><em>Remembered fondly.</em></h2></div>
        <p>At Coffee Tales, every bake begins with good ingredients, patient hands and a love for the little details. From a quiet afternoon treat to a table full of celebration, we make each moment feel special.</p>
      </section>

      <section className="menu-section" id="menu">
        <div className="section-heading"><div><div className="section-kicker">02 / THE GOOD STUFF</div><h2>A menu worth<br/><em>lingering over.</em></h2></div><p>Rich, comforting and made for sharing.<br/>Find your next favourite.</p></div>
        <div className="filter-row">{["All","Brownies","Cakes"].map(c=><button key={c} className={category===c?"filter active":"filter"} onClick={()=>setCategory(c)}>{c}</button>)}</div>
        <div className="product-grid">{visibleProducts.map((p,i)=><article className="product-card" key={p.id} style={{"--delay":`${i*70}ms`}}>
          <div className="product-image"><img src={p.image} alt={p.name} loading="lazy"/><span>{p.tag}</span></div>
          <div className="product-info"><div><p className="product-category">{p.category}</p><h3>{p.name}</h3><p>{p.description}</p></div><div className="product-buy"><strong>{money(p.price)}</strong><button onClick={()=>changeQty(p.id,1)} aria-label={`Add ${p.name} to bag`}>Add +</button></div></div>
        </article>)}</div>
        <p className="menu-footnote">Prices are indicative. The café will confirm availability and the final order before preparation.</p>
      </section>

      <section className="celebrate" id="celebrate">
        <div className="celebrate-image"><img src="https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=1200&q=85" alt="A celebration table decorated for a special occasion" loading="lazy"/><div className="celebrate-label">MAKE IT<br/><b>MEMORABLE</b></div></div>
        <div className="celebrate-copy"><div className="section-kicker">03 / YOUR SPECIAL DAY</div><h2>Some moments<br/>deserve a <em>little more.</em></h2><p>Birthday candles, anniversary surprises or a celebration just because. Tell us what you have in mind and our team will get in touch to plan the sweet details.</p>
          <ul><li>Birthday cakes & brownie boxes</li><li>Anniversary treats & thoughtful surprises</li><li>Custom messages and celebration requests</li></ul>
          <a className="button button-outline" href="#event-form">Plan your celebration <span>↗</span></a>
        </div>
      </section>

      <section className="event-section" id="event-form">
        <div className="event-heading"><div className="section-kicker">04 / LET'S CELEBRATE</div><h2>Tell us about<br/><em>your occasion.</em></h2><p>Share a few details. We'll contact you to confirm availability, ideas and pricing.</p></div>
        <form className="form-card" onSubmit={submitEvent}>
          <div className="form-title"><span>CELEBRATION ENQUIRY</span><span>01 — 04</span></div>
          <div className="field-grid">
            <label>Your name<input name="eventName" required maxLength="80" autoComplete="name" placeholder="Full name"/></label>
            <label>Phone number<input name="eventPhone" required type="tel" maxLength="20" autoComplete="tel" placeholder="+91"/></label>
            <label>Email address<input name="eventEmail" required type="email" maxLength="254" autoComplete="email" placeholder="you@example.com"/></label>
            <label>Celebration<select name="eventType" required><option value="Birthday">Birthday</option><option value="Anniversary">Anniversary</option><option value="Surprise celebration">Surprise event</option><option value="Other celebration">Other celebration</option></select></label>
            <label>Date<input name="eventDate" type="date" min={todayIndia()} required/></label>
            <label>Preferred time<input name="eventTime" type="time" min="09:00" max="21:59" required/></label>
            <label>Number of guests<input name="guests" type="number" min="1" max="200" defaultValue="2" required/></label>
            <label className="full-field">Tell us your ideas<textarea name="message" rows="3" maxLength="1000" placeholder="Cake flavour, message, surprise details or anything we should know..."/></label>
          </div>
          <input className="honeypot" name="website" tabIndex="-1" autoComplete="off" aria-hidden="true"/>
          <div className="form-bottom"><small>Your details are used only to respond to this enquiry. See our <a href="#privacy">privacy note</a>.</small><button className="button button-dark" disabled={eventBusy}>{eventBusy?"Sending...":"Send enquiry ↗"}</button></div>
          {eventNotice && <p className="form-notice" role="status">{eventNotice}</p>}
        </form>
      </section>

      <section className="order-section" id="order">
        <div><div className="section-kicker">05 / MADE FOR YOU</div><h2>Your sweet<br/><em>moment awaits.</em></h2><p>Add your favourites to the bag and send an order request. We'll contact you to confirm stock and pickup.</p><button className="button button-light" onClick={()=>setCartOpen(true)}>View your bag ({cartItems.reduce((s,p)=>s+p.quantity,0)}) ↗</button></div>
        <div className="order-art"><img src="https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=1000&q=85" alt="Chocolate brownie on a plate" loading="lazy"/><span>THE<br/>SWEET<br/><i>DETAILS</i></span></div>
      </section>

      <section className="contact-section" id="contact"><div><div className="section-kicker">06 / COME SAY HELLO</div><h2>We'd love to<br/><em>hear from you.</em></h2></div><div className="contact-details"><p>For orders, celebration enquiries and questions, send us a note through the forms on this page.</p><p className="contact-hours">ORDER & ENQUIRY HOURS<br/><strong>09:00 AM – 10:00 PM IST</strong></p><p className="contact-note">Add your café address, phone number and social links here before publishing.</p></div></section>
    </main>

    <footer className="footer" id="privacy"><div className="footer-brand">COFFEE <i>TALES</i><p>Sweet stories, made fresh.</p></div><div><span className="footer-label">EXPLORE</span><a href="#menu">Menu</a><a href="#celebrate">Celebrations</a><a href="#contact">Contact</a></div><div><span className="footer-label">CUSTOMER PRIVACY</span><a href="#privacy-policy">Privacy policy</a><a href="mailto:hello@coffeetales.example">Email the café</a></div><div className="footer-bottom"><span>© {new Date().getFullYear()} Coffee Tales. All rights reserved.</span><span>BAKED WITH CARE · SERVED WITH HEART</span></div>
      <div className="privacy-copy" id="privacy-policy"><h3>Privacy note</h3><p>We collect the name, contact details and order or event information you submit so the café can respond and fulfil your request. Information is sent to the café's private server and is not displayed publicly. Access should be limited to authorised café staff. We do not sell customer details. Information may be processed by hosting, database and email providers only as needed to operate this service. Do not submit payment card details in these forms. Contact the café to request access, correction or deletion of your enquiry information, subject to applicable record-keeping requirements. The café must add its real contact details and confirm its retention practices before launch.</p></div>
    </footer>

    {cartOpen && <div className="drawer-backdrop" onClick={()=>setCartOpen(false)}><aside className="cart-drawer" onClick={e=>e.stopPropagation()}><div className="drawer-head"><div><span className="section-kicker">YOUR SELECTION</span><h2>Your bag</h2></div><button className="close-button" onClick={()=>setCartOpen(false)} aria-label="Close bag">×</button></div>
      {cartItems.length===0 ? <p className="empty-bag">Your bag is waiting for something sweet. Add a brownie or cake from the menu.</p> : <><div className="cart-lines">{cartItems.map(p=><div className="cart-line" key={p.id}><div><strong>{p.name}</strong><small>{money(p.price)} each</small></div><div className="qty"><button onClick={()=>changeQty(p.id,-1)} aria-label="Decrease quantity">−</button><span>{p.quantity}</span><button onClick={()=>changeQty(p.id,1)} aria-label="Increase quantity">+</button></div><b>{money(p.price*p.quantity)}</b></div>)}</div><div className="cart-total"><span>Estimated total</span><strong>{money(total)}</strong></div>
      <form className="checkout-form" onSubmit={submitOrder}><h3>Order details</h3><label>Name<input name="customerName" required maxLength="80" autoComplete="name"/></label><label>Phone<input name="phone" type="tel" required maxLength="20" autoComplete="tel"/></label><label>Email<input name="email" type="email" required maxLength="254" autoComplete="email"/></label><div className="field-grid"><label>Pickup date<input name="pickupDate" type="date" min={todayIndia()} required/></label><label>Pickup time<input name="pickupTime" type="time" min="09:00" max="21:59" required/></label></div><input className="honeypot" name="website" tabIndex="-1" autoComplete="off" aria-hidden="true"/><button className="button button-dark full-button" disabled={orderBusy}>{orderBusy?"Sending order...":`Send order request · ${money(total)}`}</button><small>Payment is arranged directly with the café after confirmation. This form does not charge you.</small></form></>}
      {notice && <p className="form-notice" role="status">{notice}</p>}
    </aside></div>}
  </div>;
}

export default App;
