export const compatibleDonors = {
  'O-': ['O-'],
  'O+': ['O-', 'O+'],
  'A-': ['O-', 'A-'],
  'A+': ['O-', 'O+', 'A-', 'A+'],
  'B-': ['O-', 'B-'],
  'B+': ['O-', 'O+', 'B-', 'B+'],
  'AB-': ['O-', 'A-', 'B-', 'AB-'],
  'AB+': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
}

export function findMatchingDonors(donors, request) {
  const compatible = compatibleDonors[request.bloodGroup] || []
  return donors.filter(donor =>
    donor.active !== false &&
    compatible.includes(donor.bloodGroup) &&
    (!request.location || !donor.location ||
      donor.location.toLowerCase().includes(request.location.toLowerCase()) ||
      request.location.toLowerCase().includes(donor.location.toLowerCase()))
  )
}
