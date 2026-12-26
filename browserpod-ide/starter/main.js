const count = document.querySelector('#count')
const total = document.querySelector('#total')
const more = document.querySelector('#more')
const less = document.querySelector('#less')

let quantity = 1
let price

function render() {
  count.textContent = quantity
  total.textContent = '$' + quantity * price
  less.disabled = quantity === 1
}

function setPrice(value) {
  if (!isNumber(value) || value <= 0) {
    throw new Error('Enter a positive price')
  }
  price = Number(value)
  const rate = document.querySelector('#rate')
  rate.textContent = '$' + price + ' each'
  render()
}

more.onclick = () => {
  quantity++
  render()
}

less.onclick = () => {
  if (quantity > 1) quantity--
  render()
}
