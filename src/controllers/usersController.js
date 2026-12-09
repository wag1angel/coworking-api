// I den här filen har jag Admins verktyg för användare: lista och ta bort.
// Bara Admin kommer hit (se routes/users.js).
import { User } from "../models/User.js";
import { Booking } from "../models/Booking.js";
import { httpError } from "../utils/httpError.js";
import { isId } from "../utils/validation.js";

// GET /users: jag listar alla användare, sorterade på namn.
// Lösenordshasharna syns inte, för toJSON i User-modellen tar bort dem.
export async function listUsers(req, res) {
  const users = await User.find().sort({ username: 1 });
  res.json(users);
}

// DELETE /users/:id: jag tar bort en användare och alla användarens bokningar
export async function deleteUser(req, res) {
  // 1. En Admin får inte ta bort sig själv, annars kan det sluta utan någon Admin. (400)
  if (req.params.id === req.user.id) {
    throw httpError(400, "Du kan inte ta bort ditt eget konto");
  }

  // 2. Jag tar bort användaren. Fanns den inte svarar jag 404.
  const user = isId(req.params.id) ? await User.findByIdAndDelete(req.params.id) : null;
  if (!user) throw httpError(404, "Användaren finns inte");

  // 3. Jag tar bort användarens bokningar också, så att ingen persondata blir kvar (GDPR)
  await Booking.deleteMany({ userId: user._id });
  res.status(204).end();
}
