import { price } from './pricing.js'
import './style.css'

export default function App() {
  const [quantity, setQuantity] = React.useState(1)
  return (
    <article className="ticket">
      <header>
        <div className="pass">✳ REACT WORKSHOP</div>
        <h1>Creative Coding</h1>
      </header>
      <section>
        <div className="row">
          <div>
            <strong>Tickets</strong>
            <p>${price} each</p>
          </div>
          <div className="stepper">
            <button disabled={quantity === 1}
              onClick={() => setQuantity(quantity - 1)}>−</button>
            <span id="count">{quantity}</span>
            <button id="more"
              onClick={() => setQuantity(quantity + 1)}>+</button>
          </div>
        </div>
        <div className="row total">
          <strong>Total</strong>
          <b id="total">${quantity * price}</b>
        </div>
      </section>
      <footer>
        <div className="barcode" />
        <small>VITE · 0248</small>
      </footer>
    </article>
  )
}
