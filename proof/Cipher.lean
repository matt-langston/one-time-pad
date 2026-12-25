/-!
# The cipher in this app, proved

Lean checks every step of this file. It needs only Lean 4.33, no other library:

    lean proof/Cipher.lean

What is proved, for the mathematics written here:

* `read_back`: the reader gets the message back, and both people cross out the same key letters.
* `one_key_page_for_every_message`: if key letters are chosen by chance, every code is equally likely, whatever
  the message says and however short it is.
* `code_teaches_nothing`: so a stranger who sees the code learns nothing about the message (Shannon, 1949).
* `team_needs_everyone`: with one team key missing, the others still know nothing.

What is not proved: that `js/core.js` does the same as this file (`test/core.test.js` checks its slider rule
for every letter and key), that key letters are random and used once, or anything about phones, browsers and the
internet.
-/
namespace OneTimePad

/-! ## The slider -/

/-- A letter, A = 0 to Z = 25. Adding and subtracting wrap round. -/
abbrev Col := Fin 26

def encCol (m k : Col) : Col := m - k - 1
def decCol (c k : Col) : Col := c + k + 1

theorem decCol_encCol : ∀ m k : Col, decCol (encCol m k) k = m := by decide +kernel
theorem encCol_decCol : ∀ c k : Col, encCol (decCol c k) k = c := by decide +kernel

/-! ## Counting every key page -/

def cols : List Col := List.finRange 26

/-- Every way to choose `n` random letters. -/
def choices : Nat → List (List Col)
  | 0 => [[]]
  | n + 1 => cols.flatMap fun k => (choices n).map (k :: ·)

theorem choices_length (n : Nat) : (choices n).length = 26 ^ n := by
  induction n with
  | zero => rfl
  | succ n ih =>
    have : ∀ l : List Col, (l.flatMap fun k => (choices n).map (k :: ·)).length = l.length * 26 ^ n := by
      intro l; induction l with
      | nil => simp
      | cons a l ihl => simp [List.flatMap_cons, ihl, ih, Nat.add_mul, Nat.add_comm]
    rw [choices, this, Nat.pow_succ, Nat.mul_comm]; rfl

theorem one_key : ∀ m c : Col, cols.countP (fun k => encCol m k == c) = 1 := by decide +kernel
theorem one_fill : ∀ c : Col, cols.countP (fun k => k == c) = 1 := by decide +kernel

theorem sum_if (l : List Col) (p : Col → Bool) (T : Nat) :
    (l.map fun k => if p k then T else 0).sum = l.countP p * T := by
  induction l with
  | nil => simp
  | cons a l ih => cases h : p a <;> simp [h, ih, Nat.add_mul, Nat.add_comm]

theorem countP_choices (n : Nat) (p : List Col → Bool) (q : Col → Bool) (s : List Col → Bool)
    (h : ∀ k r, p (k :: r) = (q k && s r)) :
    (choices (n + 1)).countP p = cols.countP q * (choices n).countP s := by
  rw [choices, List.countP_flatMap, ← sum_if]
  congr 1; apply List.map_congr_left; intro k _
  simp only [Function.comp, List.countP_map]
  cases hq : q k
  · simp only [Bool.false_eq_true, if_false]
    apply List.countP_eq_zero.mpr; intro r _; simp [h, hq]
  · simp only [if_true]; apply List.countP_congr; intro r _; simp [h, hq]

/-! ## Secrecy -/

/-- The writer codes each box of `text` with its own random letter. When the text ends, random letters fill the
rest of the sheet. -/
def send : List Col → List Col → List Col
  | [], r => r
  | _ :: _, [] => []
  | m :: t, k :: r => encCol m k :: send t r

/-- How many of the `26 ^ n` equally likely choices turn `text` into exactly `code`. -/
def ways (n : Nat) (text code : List Col) : Nat := (choices n).countP fun r => send text r == code

/-- **Every message of up to `n` boxes gives every code in exactly one way.** -/
theorem one_key_page_for_every_message (n : Nat) : ∀ text code : List Col, text.length ≤ n →
    code.length = n → ways n text code = 1 := by
  induction n with
  | zero =>
    intro t c ht hc
    have ht : t = [] := List.eq_nil_of_length_eq_zero (Nat.le_zero.mp ht)
    have hc : c = [] := List.eq_nil_of_length_eq_zero hc
    subst ht hc; decide
  | succ n ih =>
    intro t c ht hc
    match c, hc with
    | a :: c, hc =>
      have hc : c.length = n := by simpa using hc
      match t, ht with
      | [], _ =>
        have key := countP_choices n (fun r => send [] r == a :: c) (fun k => k == a)
          (fun r => send [] r == c) (by intro k r; simp [send])
        have hi := ih [] c (Nat.zero_le _) hc
        unfold ways at hi ⊢
        rw [key, hi, one_fill]
      | m :: t, ht =>
        have ht : t.length ≤ n := by simpa using ht
        have key := countP_choices n (fun r => send (m :: t) r == a :: c) (fun k => encCol m k == a)
          (fun r => send t r == c) (by intro k r; simp [send])
        have hi := ih t c ht hc
        unfold ways at hi ⊢
        rw [key, hi, one_key]

/-- **Shannon's perfect secrecy.** `texts` lists what the message might be, and `w` says how likely a stranger
already thought each one. Seeing the code changes nothing. Without fractions, this says
P(t | code) = w t * ways t / sum (w * ways) is the same as w t / sum w. -/
theorem code_teaches_nothing (n : Nat) (texts : List (List Col)) (w : List Col → Nat)
    (hfit : ∀ t ∈ texts, t.length ≤ n) (code : List Col) (hc : code.length = n) (t : List Col)
    (ht : t ∈ texts) :
    (w t * ways n t code) * (texts.map w).sum = w t * (texts.map fun u => w u * ways n u code).sum := by
  have : (texts.map fun u => w u * ways n u code) = texts.map w := by
    apply List.map_congr_left; intro u hu
    rw [one_key_page_for_every_message n u code (hfit u hu) hc, Nat.mul_one]
  rw [this, one_key_page_for_every_message n t code (hfit t ht) hc, Nat.mul_one]

/-! ## Team messages -/

/-- One layer: a whole sheet coded with one reader's key letters. -/
def layer (sheet key : List Col) : List Col := List.zipWith encCol sheet key
def unlayer (sheet key : List Col) : List Col := List.zipWith decCol sheet key

theorem layer_eq_iff : ∀ s k c : List Col, s.length = k.length → c.length = k.length →
    (layer s k = c ↔ s = unlayer c k)
  | [], [], [], _, _ => by simp [layer, unlayer]
  | a :: s, b :: k, d :: c, hs, hc => by
    have ih := layer_eq_iff s k c (by simpa using hs) (by simpa using hc)
    simp only [layer, unlayer] at ih
    simp only [layer, unlayer, List.zipWith_cons_cons, List.cons.injEq, ih]
    constructor
    · rintro ⟨rfl, h⟩; exact ⟨(decCol_encCol a b).symm, h⟩
    · rintro ⟨rfl, h⟩; exact ⟨encCol_decCol d b, h⟩

theorem layer_is_send : ∀ s k : List Col, s.length = k.length → layer s k = send s k
  | [], [], _ => rfl
  | a :: s, b :: k, h => by
    have := layer_is_send s k (by simpa using h)
    simp only [layer] at this
    simp [layer, send, this]

theorem mem_choices_length : ∀ (n : Nat) (r : List Col), r ∈ choices n → r.length = n
  | 0, r, h => by simp [choices] at h; simp [h]
  | n + 1, r, h => by
    simp only [choices, List.mem_flatMap, List.mem_map] at h
    obtain ⟨_, _, r', hr, rfl⟩ := h
    simp [mem_choices_length n r' hr]

/-- **With one key missing, every code is still equally likely for every message**, even for someone who knows
all the other keys. `sheet` is the message with any layers added before the missing one, and `after` holds the
keys of the layers added later. -/
theorem team_needs_everyone (n : Nat) (sheet : List Col) (hs : sheet.length = n) (after : List (List Col)) :
    ∀ code : List Col, code.length = n → (∀ k ∈ after, k.length = n) →
      (choices n).countP (fun missing => after.foldl layer (layer sheet missing) == code) = 1 := by
  suffices h : ∀ (rest : List (List Col)) (code : List Col), code.length = n →
      (∀ k ∈ rest, k.length = n) →
      (choices n).countP (fun missing => rest.reverse.foldl layer (layer sheet missing) == code) = 1 by
    intro code hc ha
    simpa using h after.reverse code hc (by simpa using ha)
  intro rest
  induction rest with
  | nil =>
    intro code hc _
    rw [← one_key_page_for_every_message n sheet code (Nat.le_of_eq hs) hc, ways]
    apply List.countP_congr; intro r hr
    simp [layer_is_send sheet r (by rw [hs, mem_choices_length n r hr])]
  | cons k rest ih =>
    intro code hc ha
    have hk : k.length = n := ha k (by simp)
    have hr : ∀ k ∈ rest, k.length = n := fun k h => ha k (by simp [h])
    rw [← ih (unlayer code k) (by simp [unlayer, hc, hk]) hr]
    apply List.countP_congr; intro r hrc
    have hlen : ∀ (ks : List (List Col)), (∀ k ∈ ks, k.length = n) → ∀ s : List Col, s.length = n →
        (ks.foldl layer s).length = n := by
      intro ks; induction ks with
      | nil => intro _ s h; simpa using h
      | cons a ks ih' =>
        intro hks s h
        exact ih' (fun k hk' => hks k (by simp [hk'])) _ (by simp [layer, h, hks a (by simp)])
    have hl := hlen rest.reverse (by simpa using hr) (layer sheet r)
      (by simp [layer, hs, mem_choices_length n r hrc])
    simp only [List.reverse_cons, List.foldl_append, List.foldl_cons, List.foldl_nil, beq_iff_eq]
    exact layer_eq_iff _ k code (by rw [hl, hk]) (by rw [hc, hk])

/-! ## Reading back

A message here is letters, spaces and symbols. X stands for a space. A real X, which the app writes as QJX, is
covered by the tests and not by this proof. -/

/-- One box: its column, and whether it is on the bottom row of the slider. -/
structure Box where
  low : Bool
  col : Col
deriving DecidableEq

def letter (c : Col) : Box := ⟨false, c⟩

abbrev J : Col := 9
abbrev N : Col := 13
abbrev Q : Col := 16
abbrev X : Col := 23

/-- Message to letters. `d` is true while a number or symbol run is open. -/
def prep : Bool → List Box → List Col
  | _, [] => []
  | true, ⟨true, c⟩ :: m => c :: prep true m
  | false, ⟨true, c⟩ :: m => Q :: J :: c :: prep true m
  | true, ⟨false, c⟩ :: m => X :: c :: prep false m
  | false, ⟨false, c⟩ :: m => c :: prep false m

def finish : List Col := [X, N, N, N, N]
def prepare (m : List Box) : List Col := prep false m ++ finish

/-- The reader. X NNNN ends the message. QJ means look down. While looking down, X means look up again.
Gives the message and how many key letters to cross out. -/
def read : Bool → List Col → Option (List Box × Nat)
  | _, [] => none
  | d, a :: rest =>
    if a = X ∧ rest.take 4 = [N, N, N, N] then some ([], 5)
    else if d then
      if a = X then (read false rest).map fun (m, n) => (m, n + 1)
      else (read true rest).map fun (m, n) => (⟨true, a⟩ :: m, n + 1)
    else match a, rest with
      | a, b :: rest' =>
        if a = Q ∧ b = J then (read true rest').map fun (m, n) => (m, n + 2)
        else (read false (b :: rest')).map fun (m, n) => (⟨false, a⟩ :: m, n + 1)
      | _, [] => none
termination_by _ l => l.length

/-- What a writer must reword: %, a Q directly followed by a J, and four Ns in a row. -/
def allowed : List Box → Bool
  | [] => true
  | b :: m => !(b == ⟨true, X⟩) && !(b == letter Q && m.head? == some (letter J))
      && !((b :: m).take 4 == [letter N, letter N, letter N, letter N]) && allowed m

theorem starts_with_Ns (g : List Col) : ∀ (j : Nat) (m : List Box),
    (prep false m ++ X :: g).take j = List.replicate j N → m.take j = List.replicate j (letter N) := by
  intro j; induction j with
  | zero => intro m _; simp
  | succ j ih =>
    intro m h
    match m with
    | [] => simp [prep, List.replicate_succ] at h; exact absurd h.1 (by decide)
    | ⟨true, c⟩ :: m => simp [prep, List.replicate_succ] at h; exact absurd h.1 (by decide)
    | ⟨false, c⟩ :: m =>
      simp only [prep, List.cons_append, List.take_succ_cons, List.replicate_succ, List.cons.injEq] at h
      simp [List.replicate_succ, ih m h.2, letter, h.1]

theorem not_end (g : List Col) (m : List Box) (h : allowed m = true) :
    (prep false m ++ X :: g).take 4 ≠ [N, N, N, N] := by
  intro e
  have := starts_with_Ns g 4 m e
  match m with
  | [] => simp [List.replicate_succ] at this
  | b :: m =>
    simp only [allowed, Bool.and_eq_true, Bool.not_eq_true'] at h
    rw [this] at h; exact absurd h.1.2 (by decide)

theorem read_letter (c : Col) (m : List Box) (g : List Col) (h : allowed (⟨false, c⟩ :: m) = true) :
    read false (c :: (prep false m ++ X :: g))
      = (read false (prep false m ++ X :: g)).map fun (m, n) => (⟨false, c⟩ :: m, n + 1) := by
  have hm : allowed m = true := by simp only [allowed, Bool.and_eq_true] at h; exact h.2
  have hq : ¬ (c = Q ∧ (prep false m ++ X :: g).head? = some J) := by
    rintro ⟨rfl, hj⟩
    match m with
    | [] => simp [prep] at hj; exact absurd hj (by decide)
    | ⟨true, c⟩ :: m => simp [prep] at hj; exact absurd hj (by decide)
    | ⟨false, c⟩ :: m =>
      simp [prep] at hj; subst hj
      simp [allowed, letter] at h
  have hx := not_end g m hm
  generalize prep false m ++ X :: g = R at *
  match R with
  | [] => rw [read]; simp [read]
  | b :: R =>
    rw [read]
    simp only [List.head?_cons, Option.some.injEq] at hq
    rw [if_neg (fun e => hx e.2)]
    simp [hq]

theorem read_low (a : Col) (R : List Col) (ha : a ≠ X) :
    read true (a :: R) = (read true R).map fun (m, n) => (⟨true, a⟩ :: m, n + 1) := by
  rw [read.eq_def]; simp [ha]

theorem read_up (R : List Col) (h : R.take 4 ≠ [N, N, N, N]) :
    read true (X :: R) = (read false R).map fun (m, n) => (m, n + 1) := by
  rw [read.eq_def]; dsimp only; rw [if_neg (fun e => h e.2)]; simp

theorem read_signal (R : List Col) :
    read false (Q :: J :: R) = (read true R).map fun (m, n) => (m, n + 2) := by
  rw [read.eq_def]; simp [show ¬ (Q = X) by decide]

/-- **Every allowed message is read back exactly, whatever filler follows,** and the reader crosses out
exactly the key letters the writer used. `g` stands for everything after the end signal. -/
theorem read_prep (g : List Col) : ∀ (m : List Box) (d : Bool), allowed m = true →
    read d (prep d m ++ X :: N :: N :: N :: N :: g) = some (m, (prep d m).length + 5) := by
  intro m; induction m with
  | nil => intro d _; cases d <;> simp [prep, read]
  | cons b m ih =>
    intro d h
    have hm : allowed m = true := by simp only [allowed, Bool.and_eq_true] at h; exact h.2
    match b, h with
    | ⟨true, c⟩, h =>
      have hc : c ≠ X := by rintro rfl; simp [allowed] at h
      cases d
      · simp only [prep, List.cons_append]
        rw [read_signal, read_low _ _ hc, ih true hm]; simp
      · simp only [prep, List.cons_append]
        rw [read_low _ _ hc, ih true hm]; simp
    | ⟨false, c⟩, h =>
      have hl := read_letter c m (N :: N :: N :: N :: g) h
      rw [ih false hm] at hl
      cases d
      · simp only [prep, List.cons_append]; rw [hl]; simp
      · have hn := not_end (N :: N :: N :: N :: g) (⟨false, c⟩ :: m) h
        simp only [prep, List.cons_append] at hn ⊢
        rw [read_up _ hn, hl]; simp

theorem dec_enc_all : ∀ (t k : List Col), t.length = k.length →
    List.zipWith decCol (List.zipWith encCol t k) k = t
  | [], [], _ => rfl
  | a :: t, b :: k, h => by
    simp [decCol_encCol, dec_enc_all t k (by simpa using h)]

/-- **Readable.** Write with key `k`, add any filler, and read with a key page that starts with the
same letters: the message comes back, and both sides have used the same number of key letters. -/
theorem read_back (m : List Box) (h : allowed m = true) (k more filler : List Col)
    (hk : (prepare m).length = k.length) :
    read false (List.zipWith decCol (List.zipWith encCol (prepare m) k ++ filler) (k ++ more))
      = some (m, k.length) := by
  rw [List.zipWith_append (by simp [hk]), dec_enc_all _ _ hk, ← hk]
  simpa [prepare, finish] using read_prep (List.zipWith decCol filler more) m false h

end OneTimePad

#print axioms OneTimePad.one_key_page_for_every_message
#print axioms OneTimePad.code_teaches_nothing
#print axioms OneTimePad.team_needs_everyone
#print axioms OneTimePad.read_back
