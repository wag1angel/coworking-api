import { User } from "../models/User.js";
import { Booking } from "../models/Booking.js";
import { httpError } from "../utils/httpError.js";
import { isId } from "../utils/validation.js";

// GET /users (Admin). Lösenordshashen tas bort av toJSON i User-modellen.
export async function listUsers(req, res) {
  const users = await User.find().sort({ username: 1 });
  res.json(users);
}

// DELETE /users/:id (Admin).
// Användarens bokningar tas bort samtidigt, så ingen persondata blir kvar.
export async function deleteUser(req, res) {
  if (req.params.id === req.user.id) {
    throw httpError(400, "Du kan inte ta bort ditt eget konto");
  }

  const user = isId(req.params.id) ? await User.findByIdAndDelete(req.params.id) : null;
  if (!user) throw httpError(404, "Användaren finns inte");

  await Booking.deleteMany({ userId: user._id });
  res.status(204).end();
}
