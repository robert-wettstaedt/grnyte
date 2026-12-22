import AsyncStorage from '@react-native-async-storage/async-storage'

// The debug screen's own storage: it outlives a sign-out, so runs add up across fresh installs' sign-ins.

export const read = async <T>(key: string, none: T): Promise<T> => {
  const stored = await AsyncStorage.getItem(key)
  return stored == null ? none : (JSON.parse(stored) as T)
}
export const write = (key: string, value: unknown) => AsyncStorage.setItem(key, JSON.stringify(value))
export const clear = (key: string) => AsyncStorage.removeItem(key)
