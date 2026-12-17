package db

import (
	"bytes"
	"encoding/json"
	"os"
	"regexp"
	"strings"
	"testing"
)

func readFile(t *testing.T, path string) string {
	t.Helper()
	b, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	return string(b)
}

// 0003 runs on a production database that already has data, so its up step may only add.
func TestMigration0003OnlyAdds(t *testing.T) {
	up := strings.ToUpper(readFile(t, "../../migrations/0003_i18n.up.sql"))
	// Statement starts only: "ON DELETE CASCADE" on a foreign key is not a delete.
	destructive := regexp.MustCompile(`(?m)^\s*(DROP|DELETE|TRUNCATE|UPDATE)\b|DROP COLUMN|ALTER COLUMN`)
	if found := destructive.FindAllString(up, -1); len(found) > 0 {
		t.Errorf("0003 up memuat perintah yang mengubah data lama: %q", found)
	}
	if got := strings.Count(up, "ON CONFLICT DO NOTHING"); got != 2 {
		t.Errorf("kedua INSERT harus ON CONFLICT DO NOTHING, ada %d", got)
	}
	for _, column := range regexp.MustCompile(`ADD COLUMN (\w+) [^,;]*`).FindAllString(up, -1) {
		if !strings.Contains(column, "DEFAULT") {
			t.Errorf("kolom baru tanpa default akan gagal di tabel berisi: %s", column)
		}
	}
}

func TestMigration0003DownUndoesUp(t *testing.T) {
	down := readFile(t, "../../migrations/0003_i18n.down.sql")
	for _, want := range []string{"DROP TABLE tech_i18n", "DROP COLUMN lang", "DROP COLUMN caption_en", "DROP COLUMN alt_en"} {
		if !strings.Contains(down, want) {
			t.Errorf("0003 down tidak memuat %q", want)
		}
	}
}

// 0004 also runs on production data: it only adds, and the gate starts enabled.
func TestMigration0004(t *testing.T) {
	up := strings.ToUpper(readFile(t, "../../migrations/0004_site_settings.up.sql"))
	destructive := regexp.MustCompile(`(?m)^\s*(DROP|DELETE|TRUNCATE|UPDATE|ALTER)\b`)
	if found := destructive.FindAllString(up, -1); len(found) > 0 {
		t.Errorf("0004 up memuat %q", found)
	}
	if !strings.Contains(up, `('PASSWORD_GATE', '{"ENABLED": TRUE}')`) {
		t.Error("baris awal password_gate harus enabled true")
	}
	if !strings.Contains(up, "ON CONFLICT DO NOTHING") {
		t.Error("INSERT 0004 harus ON CONFLICT DO NOTHING")
	}
	if down := readFile(t, "../../migrations/0004_site_settings.down.sql"); !strings.Contains(down, "DROP TABLE site_settings") {
		t.Error("0004 down harus menghapus site_settings")
	}
}

// Same promise as 0002: the migration holds exactly what the seed JSON says. Tagline and
// description were replaced by 0008 (TestMigration0008MatchesSeed), sub and chips are still 0003's.
func TestMigration0003MatchesSeed(t *testing.T) {
	up := readFile(t, "../../migrations/0003_i18n.up.sql")
	var rows []struct {
		Key   string   `json:"key"`
		Sub   string   `json:"sub"`
		Chips []string `json:"chips"`
	}
	if err := json.Unmarshal([]byte(readFile(t, "seed/techs_id.json")), &rows); err != nil {
		t.Fatal(err)
	}
	if len(rows) != 11 {
		t.Fatalf("techs_id.json harus 11 tech, ada %d", len(rows))
	}
	quote := func(s string) string { return "'" + strings.ReplaceAll(s, "'", "''") + "'" }
	for _, r := range rows {
		chips := make([]string, len(r.Chips))
		for i, c := range r.Chips {
			chips[i] = quote(c)
		}
		start := "(" + quote(r.Key) + ", "
		end := ", " + quote(r.Sub) + ", "
		chipList := ", ARRAY[" + strings.Join(chips, ", ") + "]::text[])"
		line := regexp.MustCompile(`(?m)^.*` + regexp.QuoteMeta(start) + `.*$`).FindString(up)
		if line == "" || !strings.Contains(line, end) || !strings.HasSuffix(strings.TrimRight(line, ","), chipList) {
			t.Errorf("0003 tidak sama dengan seed untuk %s", r.Key)
		}
	}
}

// 0005 runs on production data: only adds, keeps on_rack, and its one UPDATE hides MELTWRAP.
func TestMigration0005(t *testing.T) {
	up := readFile(t, "../../migrations/0005_shopee_links.up.sql")
	upper := strings.ToUpper(up)
	destructive := regexp.MustCompile(`(?m)^s*(DROP|DELETE|TRUNCATE)|DROP COLUMN|ALTER COLUMN`)
	if found := destructive.FindAllString(upper, -1); len(found) > 0 {
		t.Errorf("0005 up memuat %q", found)
	}
	updates := regexp.MustCompile(`(?m)^s*UPDATE .*$`).FindAllString(up, -1)
	if len(updates) != 1 || updates[0] != "UPDATE techs SET visible = false WHERE key = 'meltwrap';" {
		t.Errorf("satu-satunya UPDATE harus menyembunyikan meltwrap, ada %q", updates)
	}
	if strings.Contains(strings.ToLower(up), "on_rack") && !strings.Contains(up, "tidak menyentuh on_rack") {
		t.Error("0005 tidak boleh mengubah on_rack")
	}
	if !strings.Contains(up, "ADD COLUMN visible boolean NOT NULL DEFAULT true") {
		t.Error("techs.visible harus default true agar tech lama tetap tampil")
	}
	if !strings.Contains(upper, "ON CONFLICT DO NOTHING") {
		t.Error("INSERT link harus ON CONFLICT DO NOTHING")
	}

	var links []struct {
		TechKey string  `json:"tech_key"`
		Fit     *string `json:"fit"`
		URL     string  `json:"url"`
	}
	if err := json.Unmarshal([]byte(readFile(t, "seed/tech_links.json")), &links); err != nil {
		t.Fatal(err)
	}
	if len(links) != 21 {
		t.Fatalf("tech_links.json harus 21 link, ada %d", len(links))
	}
	for _, l := range links {
		fit := "NULL"
		if l.Fit != nil {
			fit = "'" + *l.Fit + "'"
		}
		if !strings.Contains(up, "('"+l.TechKey+"', "+fit+", '"+l.URL+"', ") {
			t.Errorf("0005 tidak sama dengan seed untuk %s %s", l.TechKey, fit)
		}
		if strings.Contains(l.URL, "?") || !strings.HasPrefix(l.URL, "https://shopee.co.id/") {
			t.Errorf("link seed harus bersih tanpa query: %s", l.URL)
		}
		if l.TechKey == "aezy" && l.Fit != nil && *l.Fit == "Fitted" {
			t.Error("aezy Fitted belum punya link")
		}
	}

	down := readFile(t, "../../migrations/0005_shopee_links.down.sql")
	for _, want := range []string{"DROP TABLE tech_links", "DROP COLUMN url", "DROP COLUMN visible"} {
		if !strings.Contains(down, want) {
			t.Errorf("0005 down tidak memuat %q", want)
		}
	}
}

// The public API and the Lab index skip hidden techs (FR-134). Checked on the SQL that sqlc ran.
func TestHiddenTechsLeftOutOfPublicQueries(t *testing.T) {
	queries := readFile(t, "queries/content.sql")
	for _, want := range []string{
		"WHERE ((t.visible AND t.status <> 'draft') OR @include_hidden::boolean)",
		"WHERE visible AND status <> 'draft' AND (sqlc.narg('gender')::text IS NULL",
	} {
		if !strings.Contains(queries, want) {
			t.Errorf("content.sql tidak memuat %q", want)
		}
	}
}

// 0006 runs on production data (AC-33): it only adds, keeps Shopee links, on_rack and visible,
// and its genders plus 0007 match the seeds and SRS 15.3. Down removes only what up added.
func TestMigration0006(t *testing.T) {
	up := readFile(t, "../../migrations/0006_gender_channel.up.sql")
	upper := strings.ToUpper(up)
	if found := regexp.MustCompile(`(?m)^s*(DELETE|TRUNCATE|DROP TABLE)|DROP COLUMN`).FindAllString(upper, -1); len(found) > 0 {
		t.Errorf("0006 up memuat %q", found)
	}
	for _, column := range []string{"on_rack", "visible"} {
		if strings.Contains(up, "SET "+column) {
			t.Errorf("0006 tidak boleh mengubah %s", column)
		}
	}
	updates := regexp.MustCompile(`(?m)^s*UPDATE .*$`).FindAllString(up, -1)
	if len(updates) != 1 || updates[0] != "UPDATE techs SET genders = '{women}' WHERE key IN ('curflex', 'meltwrap');" {
		t.Errorf("satu-satunya UPDATE harus memberi women ke curflex dan meltwrap, ada %q", updates)
	}
	if !strings.Contains(up, "channel text NOT NULL DEFAULT 'shopee'") {
		t.Error("link lama harus otomatis menjadi kanal shopee")
	}
	if !strings.Contains(up, "UNIQUE NULLS NOT DISTINCT (tech_key, fit, channel)") {
		t.Error("kunci unik harus tech, fit, dan channel")
	}
	if !strings.Contains(upper, "ON CONFLICT DO NOTHING") {
		t.Error("baris pengaturan tidak boleh menimpa yang sudah ada")
	}

	for _, file := range []string{"seed/techs.json", "seed/collabs.json"} {
		var rows []struct {
			Key     string   `json:"key"`
			Genders []string `json:"genders"`
		}
		if err := json.Unmarshal([]byte(readFile(t, file)), &rows); err != nil {
			t.Fatal(err)
		}
		for _, r := range rows {
			want := "men"
			if r.Key == "curflex" || r.Key == "meltwrap" || r.Key == "therco" || r.Key == "flexe" {
				want = "women"
			}
			if len(r.Genders) != 1 || r.Genders[0] != want {
				t.Errorf("%s %s: genders %v, seharusnya [%s]", file, r.Key, r.Genders, want)
			}
		}
	}

	down := readFile(t, "../../migrations/0006_gender_channel.down.sql")
	deletes := regexp.MustCompile(`(?m)^DELETE .*$`).FindAllString(down, -1)
	if len(deletes) != 2 || !strings.Contains(down, "DELETE FROM tech_links WHERE channel = 'shopify';") {
		t.Errorf("down hanya boleh menghapus link shopify dan dua baris pengaturan, ada %q", deletes)
	}
	for _, want := range []string{"DROP COLUMN genders", "DROP COLUMN url_shopify", "DROP COLUMN channel", "UNIQUE NULLS NOT DISTINCT (tech_key, fit)"} {
		if !strings.Contains(down, want) {
			t.Errorf("0006 down tidak memuat %q", want)
		}
	}
}

// 0007 (SRS 15.3 v1.3.2) moves only THERCO and FLEXE, and only while they still hold the
// value 0006 gave them, so a gender changed in admin survives both up and down.
func TestMigration0007(t *testing.T) {
	up := readFile(t, "../../migrations/0007_gender_fix.up.sql")
	down := readFile(t, "../../migrations/0007_gender_fix.down.sql")
	statements := regexp.MustCompile(`(?m)^[A-Z]+ .*$`)
	if got := statements.FindAllString(up, -1); len(got) != 1 ||
		got[0] != "UPDATE techs SET genders = '{women}' WHERE key IN ('therco', 'flexe') AND genders = '{men}';" {
		t.Errorf("0007 up: %q", got)
	}
	if got := statements.FindAllString(down, -1); len(got) != 1 ||
		got[0] != "UPDATE techs SET genders = '{men}' WHERE key IN ('therco', 'flexe') AND genders = '{women}';" {
		t.Errorf("0007 down: %q", got)
	}
}

// 0009 (Sprint 32) only gives AEZY 2 the suffix 2, matching the seed, and down only undoes
// the value it set.
func TestMigration0009(t *testing.T) {
	up := readFile(t, "../../migrations/0009_aezy2_suffix.up.sql")
	down := readFile(t, "../../migrations/0009_aezy2_suffix.down.sql")
	statements := regexp.MustCompile(`(?m)^[A-Z]+ .*$`)
	if got := statements.FindAllString(up, -1); len(got) != 1 ||
		got[0] != "UPDATE techs SET logo_suffix = '2' WHERE key = 'aezy-2' AND logo_suffix = '';" {
		t.Errorf("0009 up: %q", got)
	}
	if got := statements.FindAllString(down, -1); len(got) != 1 ||
		got[0] != "UPDATE techs SET logo_suffix = '' WHERE key = 'aezy-2' AND logo_suffix = '2';" {
		t.Errorf("0009 down: %q", got)
	}
	var rows []struct {
		Key        string `json:"key"`
		LogoSuffix string `json:"logo_suffix"`
	}
	if err := json.Unmarshal([]byte(readFile(t, "seed/techs.json")), &rows); err != nil {
		t.Fatal(err)
	}
	for _, r := range rows {
		if r.Key == "aezy-2" && r.LogoSuffix != "2" {
			t.Errorf("seed aezy-2 logo_suffix %q, harus 2", r.LogoSuffix)
		}
	}
}

// 0010 adds the card summary and fills it exactly as the seed says; down only drops the column.
func TestMigration0010MatchesSeed(t *testing.T) {
	up := readFile(t, "../../migrations/0010_tech_summary.up.sql")
	down := readFile(t, "../../migrations/0010_tech_summary.down.sql")
	var rows []struct {
		Key     string `json:"key"`
		Summary string `json:"summary"`
	}
	if err := json.Unmarshal([]byte(readFile(t, "seed/techs.json")), &rows); err != nil {
		t.Fatal(err)
	}
	filled := 0
	for _, r := range rows {
		pair := "('" + r.Key + "', '" + strings.ReplaceAll(r.Summary, "'", "''") + "')"
		if r.Summary == "" {
			if strings.Contains(up, "('"+r.Key+"',") {
				t.Errorf("0010 tidak boleh mengisi %s", r.Key)
			}
			continue
		}
		filled++
		if !strings.Contains(up, pair) {
			t.Errorf("0010 summary %s tidak sama dengan seed", r.Key)
		}
	}
	if filled != 10 || strings.Count(up, "', '") != filled {
		t.Errorf("0010 harus mengisi 10 tech dari seed, seed %d", filled)
	}
	statements := regexp.MustCompile(`(?m)^[A-Z]+ .*$`)
	if got := statements.FindAllString(down, -1); len(got) != 1 || got[0] != "ALTER TABLE techs DROP COLUMN summary;" {
		t.Errorf("0010 down: %q", got)
	}
}

// 0008 (SRS 15.11, AC-37) fills the store Lab data exactly as the seed JSON says and never
// touches on_rack, visible, genders, fits, or the buy links. Down drops every column it added.
func TestMigration0008MatchesSeed(t *testing.T) {
	up := readFile(t, "../../migrations/0008_lab_data.up.sql")
	down := readFile(t, "../../migrations/0008_lab_data.down.sql")
	quote := func(s string) string { return "'" + strings.ReplaceAll(s, "'", "''") + "'" }
	compact := func(raw json.RawMessage) string {
		var b bytes.Buffer
		if err := json.Compact(&b, raw); err != nil {
			t.Fatal(err)
		}
		return quote(b.String()) + "::jsonb"
	}
	type row struct {
		Key              string          `json:"key"`
		Tagline          string          `json:"tagline"`
		Description      string          `json:"description"`
		Badge            string          `json:"badge"`
		Features         json.RawMessage `json:"features"`
		Technology       string          `json:"technology_label"`
		Partner          string          `json:"partner"`
		ColorLight       string          `json:"color_light"`
		ColorDark        string          `json:"color_dark"`
		Status           string          `json:"status"`
		Metrics          json.RawMessage `json:"metrics"`
		MetricComparator string          `json:"metric_comparator"`
		Scores           json.RawMessage `json:"scores"`
		ScoreComparator  string          `json:"score_comparator"`
		Structure        json.RawMessage `json:"structure"`
	}
	for file, lang := range map[string]string{"seed/techs.json": "'en'", "seed/techs_id.json": "'id'"} {
		var rows []row
		if err := json.Unmarshal([]byte(readFile(t, file)), &rows); err != nil {
			t.Fatal(err)
		}
		if len(rows) != 11 {
			t.Fatalf("%s harus 11 tech, ada %d", file, len(rows))
		}
		for _, r := range rows {
			text := "(" + strings.Join([]string{quote(r.Key), lang, quote(r.Tagline), quote(r.Description), quote(r.Badge), compact(r.Features)}, ", ") + ")"
			if !strings.Contains(up, text) {
				t.Errorf("0008 teks %s %s tidak sama dengan %s", r.Key, lang, file)
			}
			if lang == "'id'" {
				continue
			}
			for _, want := range []string{
				"(" + quote(r.Key) + ", " + quote(r.Technology) + ", " + quote(r.Partner) + ", ",
				quote(r.ColorLight) + ", " + quote(r.ColorDark) + ", " + quote(r.Status) + ", ",
				compact(r.Metrics) + ", " + quote(r.MetricComparator) + ", " + compact(r.Scores) + ", " + quote(r.ScoreComparator) + ", " + compact(r.Structure),
			} {
				if !strings.Contains(up, want) {
					t.Errorf("0008 %s tidak memuat %s", r.Key, want)
				}
			}
		}
	}
	for _, column := range []string{"on_rack", "visible", "genders", "fits", "tech_links"} {
		if strings.Contains(up, column+" =") || strings.Contains(up, "UPDATE "+column) {
			t.Errorf("0008 up tidak boleh mengubah %s", column)
		}
	}
	for _, column := range []string{"partner", "logo_suffix", "color_light", "color_dark", "status", "material", "weight", "cuts", "metrics", "metric_comparator", "scores", "score_comparator", "structure", "badge", "features"} {
		if !strings.Contains(down, "DROP COLUMN "+column) {
			t.Errorf("0008 down tidak menghapus %s", column)
		}
	}
}
