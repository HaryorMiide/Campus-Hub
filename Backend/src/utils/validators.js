const isValidSchoolEmail = (email) => {
  if (!email || typeof email !== "string") return false;

  // Example: 12345678@students.usw.ac.uk
  // studentnumber = 6 to 12 digits (adjust if needed)
  // schoolname = letters/numbers/hyphen allowed
  const regex = /^[0-9]{6,12}@students\.[a-z0-9-]+\.ac\.uk$/i;

  return regex.test(email.trim());
};

module.exports = { isValidSchoolEmail };
