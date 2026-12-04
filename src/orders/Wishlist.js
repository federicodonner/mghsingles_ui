import React, { useState, useEffect } from "react";
import { toast } from "../utils/toast";
import Header from "../header/Header";
import Title from "../elementos/Title";
import SideForm from "../elementos/SideForm";
import Loader from "../loader/Loader";
import { useNavigate } from "react-router-dom";
import texts from "../data/texts";
import { accessAPI, logout } from "../utils/fetchFunctions";
import WishlistEntry from "./WishlistEntry";
import "./orders.css";
import CardNameAutocomplete from "./CardNameAutocomplete";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";

// Entries are card names, not printings — so one entry covers every printing
// and condition the shop might take in. Each row says what is on sale for it
// right now.
// Alphabetical, except for anything added in this sitting — those sit on top,
// newest first, so a row you just created is where you are already looking.
// `recent` is component state, so a reload settles everything into name order.
function sortForDisplay(entries, recent) {
  const rank = new Map(recent.map((id, i) => [id, i]));
  return entries.slice().sort((a, b) => {
    const ra = rank.has(a.id) ? rank.get(a.id) : Infinity;
    const rb = rank.has(b.id) ? rank.get(b.id) : Infinity;
    if (ra !== rb) return ra - rb;
    return a.name.localeCompare(b.name);
  });
}

export default function Wishlist() {
  const [loader, setLoader] = useState(true);
  const [entries, setEntries] = useState([]);
  // The chosen suggestion, not free text: the field only yields a real card
  // name, so an entry can never be for a card that does not exist.
  const [chosen, setChosen] = useState(null);
  // Entries added in this sitting, newest first.
  //
  // The API returns the list alphabetically, which is what you want for finding
  // a card — but a row you just added would drop into the middle of the list
  // and look like nothing happened. These float to the top until the page is
  // reloaded, so the thing you just did stays where you are looking.
  const [recent, setRecent] = useState([]);
  // Whether the add-to-wishlist form is slid out.
  const [adding, setAdding] = useState(false);
  // Bumped after each add so the name field remounts fresh — otherwise its
  // internal input text lingers and the suggestion list keeps loading for the
  // card that was just added.
  const [pickerKey, setPickerKey] = useState(0);
  // The deck-list import: its sidebar, the pasted list (any deck site's
  // plain-text export), and the in-flight flag that keeps the button honest.
  const [importOpen, setImportOpen] = useState(false);
  const [listText, setListText] = useState("");
  const [importing, setImporting] = useState(false);

  // Languages and grades the shop files copies under, for the wish editor's
  // checkboxes and summaries. Loaded once here rather than per row.
  const [modifiers, setModifiers] = useState({ languages: [], conditions: [] });

  const navigate = useNavigate();

  function load() {
    accessAPI(
      "GET",
      "wishlist",
      null,
      (response) => {
        setEntries(response);
        setLoader(false);
      },
      (response) => {
        toast(response.message);
        logout();
        navigate("/login");
      }
    );
  }

  useEffect(() => {
    load();
    accessAPI(
      "GET",
      "card/modifiers",
      null,
      (response) =>
        setModifiers({
          languages: response.languages ?? [],
          conditions: response.conditions ?? [],
        }),
      (response) => toast(response.message)
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Picking a suggestion IS adding it: the field only ever yields real card
  // names, so once one is chosen there is nothing left to confirm.
  function addEntry(name) {
    if (!name) return;
    accessAPI(
      "POST",
      "wishlist",
      { name },
      (response) => {
        // Clear the selection and remount the picker so it is ready (empty, not
        // stuck loading) for the next card.
        setChosen(null);
        setPickerKey((k) => k + 1);
        if (response?.id) setRecent((ids) => [response.id, ...ids]);
        toast(`${name} ${texts.ADDED_TO_WISHLIST}`, "success");
        load();
      },
      (response) => {
        setChosen(null);
        setPickerKey((k) => k + 1);
        toast(response.message);
      }
    );
  }

  // Add every card of a pasted list ("1 Sol Ring", one per line) as an entry
  // accepting every option — the API skips names already on the list and
  // reports names the catalogue does not know.
  function importList() {
    if (!listText.trim() || importing) return;
    setImporting(true);
    accessAPI(
      "POST",
      "wishlist/import-list",
      { text: listText },
      (result) => {
        setImporting(false);
        setListText("");
        setImportOpen(false);
        let message = `${result.added}${texts.IMPORT_ADDED}`;
        if (result.existing > 0)
          message += ` · ${result.existing}${texts.IMPORT_EXISTING}`;
        if (result.notfound.length > 0)
          message += ` · ${result.notfound.length}${texts.IMPORT_NOTFOUND}: ${result.notfound
            .slice(0, 5)
            .join(", ")}${result.notfound.length > 5 ? "…" : ""}`;
        toast(message, "success");
        load();
      },
      (response) => {
        setImporting(false);
        toast(response.message);
      },
      // One lookup and insert per card takes a moment on a big deck.
      { timeout: 60000 }
    );
  }

  // Optimistic delete: the row leaves the list at once (that IS the feedback —
  // there is no per-row spinner), and only comes back if the server rejects it.
  function removeEntry(entry) {
    const previous = entries;
    setEntries((list) => list.filter((e) => e.id !== entry.id));
    accessAPI(
      "DELETE",
      `wishlist/${entry.id}`,
      null,
      () => toast(`${entry.name} ${texts.REMOVED_FROM_WISHLIST}`, "success"),
      (response) => {
        // Put it back exactly where it was and say why.
        setEntries(previous);
        toast(response.message);
      }
    );
  }

  return (
    <div>
      <Header showMenu={true} loggedIn={true} />
      <div className="ordersContainer">
        <Title
          title={texts.MY_WISHLIST}
          buttons={[
            { label: texts.ADD_WISHLIST, onClick: () => setAdding(true) },
            {
              label: texts.IMPORT_DECK,
              onClick: () => setImportOpen(true),
            },
          ]}
        />

        {loader && <Loader color="orange" />}
        {!loader && !entries.length && (
          <div className="emptyState">{texts.NO_WISHLIST}</div>
        )}

        {!loader &&
          sortForDisplay(entries, recent).map((entry) => (
            <WishlistEntry
              key={entry.id}
              entry={entry}
              modifiers={modifiers}
              onChanged={load}
              onRemove={removeEntry}
            />
          ))}
      </div>

      {/* Stays open across adds — a wishlist grows a few cards at a time, and
          each new entry floats to the top of the list behind the form. */}
      <SideForm
        open={adding}
        onClose={() => setAdding(false)}
        title={texts.ADD_WISHLIST}
      >
        <CardNameAutocomplete
          key={pickerKey}
          value={chosen}
          onChange={(name) => {
            setChosen(name);
            addEntry(name);
          }}
        />
      </SideForm>

      <SideForm
        open={importOpen}
        onClose={() => !importing && setImportOpen(false)}
        title={texts.IMPORT_DECK}
      >
        <Stack spacing={2}>
          <TextField
            label={texts.DECKLIST_LABEL}
            placeholder={"1 Sol Ring\n1 Counterspell\n..."}
            value={listText}
            onChange={(e) => setListText(e.target.value)}
            disabled={importing}
            multiline
            minRows={6}
            maxRows={14}
            fullWidth
          />
          <Button
            onClick={importList}
            disabled={importing || !listText.trim()}
          >
            {importing ? texts.ADDING : texts.DECKLIST_IMPORT}
          </Button>
          <div className="constraintHint">{texts.DECKLIST_HINT}</div>
        </Stack>
      </SideForm>
    </div>
  );
}
