const bcrypt = require("bcrypt");

async function generateHash() {
  // رمز عبوری که می‌خواهید (مثلاً 123456)
  const plainPassword = "reza.sh2002"; 
  
  // هش کردن با bcrypt
  const hashedPassword = await bcrypt.hash(plainPassword, 10);

  console.log(hashedPassword);

}

generateHash();
