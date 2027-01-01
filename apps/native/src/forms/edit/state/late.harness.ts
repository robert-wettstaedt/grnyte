import { useEffect, useState } from 'react'

/** A form's values that are read after three seconds. */
export function useLate<Values>(values: Values) {
  const [late, setLate] = useState<Values>()
  useEffect(() => {
    const timer = setTimeout(() => setLate(values), 3000)
    return () => clearTimeout(timer)
  }, [values])
  return late
}
