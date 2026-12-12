
import { supabase } from './lib/supabase'

function App() {
  async function testConnection() {
    const { data, error } = await supabase
      .from('products')
      .select(`
        name,
        price,
        product_options (
          option_name,
          option_values
        )
      `)

    console.log('PRODUCTS:', data)
    console.log('ERROR:', error)
  }

  return (
    <main>
      <h1>LOONYCROCHET</h1>
      <button onClick={testConnection}>
        TEST THE DATABASE
      </button>
    </main>
  )
}

export default App
