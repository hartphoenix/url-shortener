export const encode = (id: number): string => {
  const alphabet: string = `0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ`
  let num = id
  let backwards: string = ""

  while (backwards.length < 6) {
    backwards += alphabet[num % 62]
    num = Math.floor(num / 62)
  }

  return Array.from(backwards).reverse().join("")
}