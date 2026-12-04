import { createContext, useContext } from 'react'

export const CoursesDataContext = createContext(null)

export function usePublishedCourses() {
  const ctx = useContext(CoursesDataContext)
  if (!ctx) {
    throw new Error('usePublishedCourses must be used inside a CoursesDataProvider')
  }
  return ctx
}
