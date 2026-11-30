import { pgPool } from '../config/db.js';

const applyTrigger = async () => {
  try {
    console.log('Applying single coach assertion trigger to PostgreSQL...');
    await pgPool.query(`
      CREATE OR REPLACE FUNCTION fn_assertion_single_coach()
      RETURNS TRIGGER AS $$
      DECLARE
          v_existing_coach_id INT;
          v_existing_end_date DATE;
          v_trainer_name VARCHAR(100);
      BEGIN
          IF NEW.trainer_id IS NOT NULL AND NEW.status = 'Active' AND NEW.end_date >= CURRENT_DATE THEN
              SELECT m.trainer_id, m.end_date, CONCAT(t.first_name, ' ', t.last_name)
              INTO v_existing_coach_id, v_existing_end_date, v_trainer_name
              FROM Memberships m
              LEFT JOIN Trainers t ON m.trainer_id = t.trainer_id
              WHERE m.member_id = NEW.member_id
                AND m.status = 'Active'
                AND m.end_date >= CURRENT_DATE
                AND m.trainer_id IS NOT NULL
                AND (TG_OP = 'INSERT' OR m.membership_id <> NEW.membership_id)
              ORDER BY m.end_date DESC
              LIMIT 1;

              IF v_existing_coach_id IS NOT NULL AND v_existing_coach_id <> NEW.trainer_id THEN
                  RAISE EXCEPTION 'Assertion Violation: Member is already assigned to Coach % until %. A member must remain assigned to a single coach until their active subscription ends!', v_trainer_name, v_existing_end_date;
              END IF;
          END IF;
          RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;

      DROP TRIGGER IF EXISTS trg_assertion_single_coach ON Memberships;
      CREATE TRIGGER trg_assertion_single_coach
      BEFORE INSERT OR UPDATE ON Memberships
      FOR EACH ROW
      EXECUTE FUNCTION fn_assertion_single_coach();
    `);

    console.log('✅ Single coach assertion trigger applied successfully to PostgreSQL!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Failed to apply trigger:', err);
    process.exit(1);
  }
};

applyTrigger();
