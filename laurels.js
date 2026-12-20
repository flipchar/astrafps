import { milestones } from './trail.js'

// The miniature silhouettes follow the replay's permanent milestone bits.
const seals = [
  'M16 24Q13 8 2 6L5 12L11 15L5 14L9 19L13 20L16 26L19 20L23 19L27 14L21 15L27 12L30 6Q19 8 16 24Z',
  'M16 2L19 6A11 11 0 0 1 26 13L30 16L26 19A11 11 0 0 1 19 26L16 30L13 26A11 11 0 0 1 6 19L2 16L6 13A11 11 0 0 1 13 6ZM16 9A7 7 0 1 0 16 23A7 7 0 1 0 16 9',
  'M16 3L19 7L24 6L23 11L28 13L24 16H8L4 13L9 11L8 6L13 7ZM2 18H30V22H27V29H22V22H10V29H5V22H2Z',
  'M3 13H7V27H3ZM9 8H13V27H9ZM14 3H18V29H14ZM19 8H23V27H19ZM25 13H29V27H25Z',
  'M15 2L4 18H15ZM17 5L28 18H17ZM1 20H31L25 27H8Z',
  'M16 27Q1 23 3 12Q4 6 9 9Q16 0 23 9Q28 6 29 12Q31 23 16 27ZM16 12A5 5 0 1 0 16 22A5 5 0 1 0 16 12',
  'M12 7L27 3V21A5 4 0 1 1 24 17V10L15 12V24A5 4 0 1 1 12 20Z',
  'M3 28V14L9 3L15 14V28H11V19H7V28ZM17 28V14L23 3L29 14V28H25V19H21V28Z',
  'M9 3L16 15L9 28L2 15ZM23 3L30 15L23 28L16 15ZM23 10L20 15L23 21L26 15Z',
  'M3 8L10 15L16 4L22 15L29 8L26 23H6ZM6 25H26V28H6Z',
  'M3 4Q4 14 13 15L17 11L20 15Q28 12 29 4Q34 17 23 20L19 28H13L9 20Q-2 17 3 4ZM10 17L14 18V21ZM22 17L18 18V21Z',
]
export function honorsRow(flags) {
  const feats = milestones.slice(11)
  const earned = (i) => !!(flags & (1 << (i + 11)))
  const count = feats.filter((_, i) => earned(i)).length
  return (
    '<section class="laurels"><h2>FEATS &nbsp; ' +
    count +
    ' / ' +
    feats.length +
    '</h2><div>' +
    feats
      .map(([label, color], i) => {
        const state = earned(i) ? 'Earned' : 'Missed'
        return (
          '<button data-feat="' +
          i +
          '" style="--tone:' +
          color +
          '" aria-label="' +
          label +
          ' · ' +
          state +
          '" class="' +
          (earned(i) ? 'won' : 'lost') +
          '"><svg viewBox="0 0 32 32" aria-hidden="true"><path fill-rule="evenodd" d="' +
          seals[i] +
          '"/></svg><span>' +
          label +
          '</span></button>'
        )
      })
      .join('') +
    '</div></section>'
  )
}

export function crest(grade) {
  let feathers = ''
  for (let i = 0; i < 5; i++)
    feathers +=
      '<path d="M37 ' +
      (37 + i * 7) +
      ' Q14 ' +
      (43 + i * 7) +
      ' ' +
      (1 + i * 3) +
      ' ' +
      (16 + i * 13) +
      ' Q' +
      (11 + i * 3) +
      ' ' +
      (51 + i * 7) +
      ' 41 ' +
      (47 + i * 7) +
      'Z"/>'
  return (
    '<strong class="laurelRank" aria-label="Rank ' +
    grade +
    '"><svg aria-hidden="true" viewBox="0 0 156 110"><g fill="currentColor">' +
    feathers +
    '<g transform="translate(156 0) scale(-1 1)">' +
    feathers +
    '</g><path d="M78 1 85 17 103 11 99 24 114 23 106 40H50L42 23 57 24 53 11 71 17ZM65 87 78 109 91 87Z"/></g><circle cx="78" cy="55" r="40" fill="#171021" stroke="currentColor" stroke-width="3"/><circle cx="78" cy="55" r="35" stroke="#ae6736" fill="none"/></svg>' +
    grade +
    '</strong>'
  )
}
