SELECT
  `pop`.`User`.`id` AS `userId`,
  `pop`.`User`.`wallet` AS `wallet`,
  `pop`.`UserProfile`.`name` AS `name`,
  IFNULL(`sw`.`totalSolWagered`, 0) AS `amount`,
  IFNULL(`sw`.`createdAt`, `pop`.`User`.`createdAt`) AS `createdAt`
FROM
  (
    (
      `pop`.`User`
      LEFT JOIN (
        SELECT
          `pop`.`Debit`.`userId` AS `userId`,
          sum(`pop`.`Debit`.`amount`) AS `totalSolWagered`,
          `pop`.`Debit`.`createdAt` AS `createdAt`
        FROM
          `pop`.`Debit`
        WHERE
          `pop`.`Debit`.`createdAt` >= CURRENT_TIMESTAMP() - INTERVAL 7 DAY
        GROUP BY
          `pop`.`Debit`.`userId`
      ) `sw` ON(`sw`.`userId` = `pop`.`User`.`id`)
    )
    LEFT JOIN `pop`.`UserProfile` ON(`pop`.`User`.`id` = `pop`.`UserProfile`.`userId`)
  )